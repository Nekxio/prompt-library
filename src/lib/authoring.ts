import { stringify } from 'yaml';
import { promptMetadataSchema } from './prompt-metadata.ts';
import {
  parseTemplate,
  serializeTemplate,
  type TemplatePart,
} from './template.ts';

type WorkshopField = { name: string; label: string };
type PassageChoice = { label: string } | { reuse: string };
export type Passage = WorkshopField & { start: number; end: number };
export type CatalogueAddress = { id: string; slug: string };
type WorkshopMetadata = CatalogueAddress & {
  title: string;
  description: string;
  category: string;
  agents: string[];
};

const identifierWords = (value: string): string[] =>
  value
    .toLowerCase()
    .replaceAll('œ', 'oe')
    .replaceAll('æ', 'ae')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .match(/[a-z0-9]+/g) ?? [];

const identifierFromLabel = (
  label: string,
  separator: string,
  prefix: string,
) => {
  const words = identifierWords(label);
  if (!words.length || !/^[a-z]/.test(words[0]!)) words.unshift(prefix);
  return words.join(separator);
};

export const suggestSlug = (title: string) =>
  title.trim() ? identifierFromLabel(title, '-', 'modele') : '';

export class PassageError extends Error {
  readonly field: 'source' | 'name' | 'choice';

  constructor(field: PassageError['field'], message: string) {
    super(message);
    this.field = field;
  }
}

const registerPassage = (
  source: string,
  passages: Passage[],
  start: number,
  end: number,
  choice: PassageChoice,
): Passage[] => {
  if (
    !Number.isInteger(start) ||
    !Number.isInteger(end) ||
    start < 0 ||
    end > source.length ||
    start >= end ||
    !source.slice(start, end).trim()
  )
    throw new PassageError(
      'source',
      'Sélectionnez le passage à transformer dans la consigne.',
    );
  if (passages.some((passage) => passage.start < end && passage.end > start))
    throw new PassageError(
      'source',
      'Ce passage appartient déjà à un champ. Sélectionnez un autre passage.',
    );

  let field: WorkshopField;
  if ('reuse' in choice) {
    const existing = passages.find(({ name }) => name === choice.reuse);
    if (!existing)
      throw new PassageError('choice', 'Choisissez un champ existant.');
    field = existing;
  } else {
    const label = choice.label.trim();
    if (!label) throw new PassageError('name', 'Donnez un nom au champ.');
    const name = identifierFromLabel(label, '_', 'champ');
    if (passages.some((passage) => passage.name === name))
      throw new PassageError(
        'name',
        'Ce nom existe déjà. Réutilisez ce champ ou donnez-lui un autre nom.',
      );
    field = { name, label };
  }
  return [...passages, { ...field, start, end }];
};

export const addPassage = (
  source: string,
  passages: Passage[],
  start: number,
  end: number,
  choice: PassageChoice,
): Passage[] => {
  const result = registerPassage(source, passages, start, end, choice);
  buildWorkshopTemplate(source, result);
  return result;
};

export const restoreWorkshopPassages = (source: string, stored: unknown[]) => {
  let passages: Passage[] = [];
  for (const candidate of stored) {
    if (!candidate || typeof candidate !== 'object') continue;
    const { start, end, name, label } = candidate as Partial<Passage>;
    if (
      typeof start !== 'number' ||
      typeof end !== 'number' ||
      typeof name !== 'string' ||
      typeof label !== 'string'
    )
      continue;
    const field = passages.find((p) => p.name === name);
    if (field && field.label !== label) continue;
    try {
      // Restore ranges even while the draft has invalid template syntax.
      const next = registerPassage(
        source,
        passages,
        start,
        end,
        field ? { reuse: name } : { label },
      );
      if (next.at(-1)?.name === name) passages = next;
    } catch {
      continue;
    }
  }
  return passages;
};

export const movePassagesAfterEdit = (
  previous: string,
  next: string,
  passages: Passage[],
  editStart = Infinity,
): Passage[] => {
  if (!passages.length || previous === next) return passages;
  let start = 0;
  const prefixLimit = Math.min(editStart, previous.length, next.length);
  while (start < prefixLimit && previous[start] === next[start]) start++;
  let beforeEnd = previous.length;
  let afterEnd = next.length;
  while (
    beforeEnd > start &&
    afterEnd > start &&
    previous[beforeEnd - 1] === next[afterEnd - 1]
  ) {
    beforeEnd--;
    afterEnd--;
  }
  const shift = next.length - previous.length;
  return passages.flatMap((passage) => {
    if (passage.end <= start) return [passage];
    if (passage.start < beforeEnd) return [];
    return [
      { ...passage, start: passage.start + shift, end: passage.end + shift },
    ];
  });
};

export const buildWorkshopTemplate = (source: string, passages: Passage[]) => {
  if (!source.trim()) throw new Error('Saisissez une consigne.');
  const fields = Object.fromEntries(
    passages.map(({ name, label }) => [name, { label }]),
  );
  let cursor = 0;
  const parts: TemplatePart[] = [];
  for (const { start, end, name } of passages.toSorted(
    (a, b) => a.start - b.start,
  )) {
    parts.push(
      { kind: 'text', text: source.slice(cursor, start) },
      { kind: 'field', name },
    );
    cursor = end;
  }
  parts.push({ kind: 'text', text: source.slice(cursor) });
  const body = serializeTemplate(parts);
  try {
    return { body, fields, template: parseTemplate(body, fields) };
  } catch {
    throw new Error(
      'Une accolade touche le début d’un champ. Incluez-la dans la sélection ou séparez-la du champ.',
    );
  }
};

const metadataInstructions: Record<keyof WorkshopMetadata, string> = {
  id: 'Rechargez la page pour générer un nouvel identifiant.',
  title: 'Donnez un titre au modèle.',
  description: 'Décrivez le résultat attendu.',
  slug: 'Pour l’adresse, commencez par une lettre minuscule et utilisez des lettres sans accent, des chiffres et des tirets simples.',
  category: 'Choisissez une catégorie.',
  agents: 'Choisissez au moins un outil compatible.',
};

export class MetadataError extends Error {
  field: keyof WorkshopMetadata;

  constructor(field: keyof WorkshopMetadata, message: string) {
    super(message);
    this.field = field;
  }
}

export const downloadSource = (
  model: ReturnType<typeof buildWorkshopTemplate>,
  metadata: WorkshopMetadata,
  catalogue: CatalogueAddress[],
) => {
  const result = promptMetadataSchema.safeParse({
    ...metadata,
    ...(model.template.fields.length ? { fields: model.fields } : {}),
  });
  if (!result.success) {
    const [firstIssue] = result.error.issues;
    const titleIssue = result.error.issues.find(
      ({ path }) => path[0] === 'title',
    );
    const key = (titleIssue ?? firstIssue)?.path[0] as keyof WorkshopMetadata;
    throw new MetadataError(
      key,
      metadataInstructions[key] ?? 'Vérifiez les informations du modèle.',
    );
  }
  if (catalogue.some(({ slug }) => slug === result.data.slug))
    throw new MetadataError(
      'slug',
      'Cette adresse est déjà utilisée. Choisissez-en une autre.',
    );
  if (catalogue.some(({ id }) => id === result.data.id))
    throw new MetadataError(
      'id',
      'Cet identifiant est déjà utilisé. Rechargez la page pour en générer un autre.',
    );
  // Astro's YAML reader also recognizes unquoted dates as timestamps.
  const frontmatter = stringify(result.data, {
    defaultStringType: 'QUOTE_DOUBLE',
    defaultKeyType: 'PLAIN',
    lineWidth: 0,
  });
  return '---\n' + frontmatter + '---\n' + model.body;
};
