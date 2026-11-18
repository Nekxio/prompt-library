export type FieldMetadata = {
  label?: string;
  help?: string;
  choices?: string[];
  checkedText?: string;
};

export type FieldDefinition = FieldMetadata & { name: string; label: string };
type FieldValue = string | boolean;
export type FieldValues = Record<string, FieldValue>;
export type TemplatePart =
  | { kind: 'text'; text: string; skillName?: true }
  | { kind: 'field'; name: string };
export type ParsedTemplate = {
  fields: FieldDefinition[];
  parts: TemplatePart[];
};

const fieldName = /^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/;
const isNonblank = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0;
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const ownValue = <T>(record: Record<string, T>, name: string): T | undefined =>
  Object.prototype.hasOwnProperty.call(record, name) ? record[name] : undefined;

const defineField = (
  name: string,
  metadata: FieldMetadata = {},
): FieldDefinition => {
  for (const key of ['label', 'help'] as const) {
    if (metadata[key] !== undefined && !isNonblank(metadata[key])) {
      throw new Error(`Field "${name}" must have a nonblank ${key}.`);
    }
  }

  const { choices, checkedText } = metadata;
  if (checkedText !== undefined) {
    if (!isNonblank(checkedText))
      throw new Error(`Field "${name}" must have nonblank checkedText.`);
    if (choices !== undefined)
      throw new Error(
        `Field "${name}" cannot combine checkedText and choices.`,
      );
  }
  if (choices !== undefined) {
    if (
      !Array.isArray(choices) ||
      choices.length === 0 ||
      !choices.every(isNonblank)
    ) {
      throw new Error(`Field "${name}" needs at least one nonblank choice.`);
    }
    if (new Set(choices.map((value) => value.trim())).size !== choices.length) {
      throw new Error(`Field "${name}" has duplicate choices.`);
    }
  }

  const label =
    metadata.label ??
    (name.charAt(0).toUpperCase() + name.slice(1)).replaceAll('_', ' ');
  return { ...metadata, name, label };
};

const syntaxError = (body: string, offset: number, reason: string) => {
  const line = body.slice(0, offset).split(/\r\n|\r|\n/).length;
  return new Error(`Template syntax error on line ${line}: ${reason}.`);
};

export const parseTemplate = (
  body: string,
  metadata: Record<string, FieldMetadata> = {},
): ParsedTemplate => {
  if (!isNonblank(body)) throw new Error('Template body is empty.');
  const fields = new Map<string, FieldDefinition>();
  const parts: TemplatePart[] = [];
  const markers = /\{\{|\}\}/g;
  let cursor = 0;

  const appendText = (text: string) => {
    if (text.length === 0) return;
    const previous = parts.at(-1);
    if (previous?.kind === 'text') previous.text += text;
    else parts.push({ kind: 'text', text });
  };

  for (
    let marker = markers.exec(body);
    marker !== null;
    marker = markers.exec(body)
  ) {
    let escapeStart = marker.index;
    while (escapeStart > cursor && body[escapeStart - 1] === '\\')
      escapeStart--;
    const slashes = marker.index - escapeStart;
    appendText(
      body.slice(cursor, escapeStart) + '\\'.repeat(Math.floor(slashes / 2)),
    );
    cursor = markers.lastIndex;

    // Backslashes only acquire escape semantics directly before a double delimiter.
    if (slashes % 2 === 1) {
      appendText(marker[0]);
      continue;
    }
    if (marker[0] === '}}')
      throw syntaxError(body, marker.index, 'unexpected closing delimiter');
    const closing = body.indexOf('}}', cursor);
    if (closing === -1)
      throw syntaxError(body, marker.index, 'missing closing delimiter');
    const name = body.slice(cursor, closing);
    if (!fieldName.test(name))
      throw syntaxError(
        body,
        marker.index,
        'expected a lowercase snake_case field name',
      );
    if (!fields.has(name))
      fields.set(name, defineField(name, ownValue(metadata, name)));
    parts.push({ kind: 'field', name });
    cursor = closing + 2;
    markers.lastIndex = cursor;
  }
  appendText(body.slice(cursor));

  for (const name of Object.keys(metadata)) {
    if (!fields.has(name))
      throw new Error(`Metadata refers to unknown field "${name}".`);
  }
  return { fields: Array.from(fields.values()), parts };
};

// Backslashes and double delimiters must survive the catalogue parser as literal text.
const escapeTemplateText = (text: string) =>
  text.replace(
    /(?<!\\)(\\*)(\{\{|\}\})/g,
    (_, slashes: string, delimiter: string) =>
      '\\'.repeat(slashes.length * 2 + 1) + delimiter,
  );

export const serializeTemplate = (parts: TemplatePart[]): string => {
  let body = '';
  let literal = '';
  for (const part of parts) {
    if (part.kind === 'text') {
      literal += part.text;
      continue;
    }
    const beforeField = escapeTemplateText(literal).replace(
      /(?<!\\)\\+$/,
      (slashes) => slashes + slashes,
    );
    body += beforeField + '{{' + part.name + '}}';
    literal = '';
  }
  return body + escapeTemplateText(literal);
};

const allowedValue = (
  field: FieldDefinition,
  value: unknown,
): value is FieldValue =>
  field.checkedText !== undefined
    ? typeof value === 'boolean'
    : typeof value === 'string' &&
      (!field.choices || field.choices.includes(value));

export const renderTemplate = (
  template: ParsedTemplate,
  values: FieldValues,
) => {
  const replacements = new Map<string, string>();
  const labels = new Map(
    template.fields.map(({ name, label }) => [name, label]),
  );
  const invalidFields: string[] = [];
  for (const field of template.fields) {
    const value = ownValue(values, field.name);
    if (field.checkedText !== undefined) {
      replacements.set(field.name, value === true ? field.checkedText : '');
    } else if (isNonblank(value) && allowedValue(field, value)) {
      replacements.set(field.name, value);
    } else {
      invalidFields.push(field.name);
    }
  }
  const parts = template.parts.map((part, index) => {
    if (part.kind === 'text')
      return {
        text: part.text,
        unresolved: false,
        ...(part.skillName && { skillName: part.skillName }),
      };
    const text = replacements.get(part.name);
    if (text !== undefined) return { text, unresolved: false };
    const label = labels.get(part.name)!;
    const previous = template.parts[index - 1];
    const heading =
      previous?.kind === 'text'
        ? previous.text.match(
            /(?:^|\r?\n)#{1,6} ([^\r\n]+)\r?\n(?:[ \t]*\r?\n)*$/,
          )?.[1]
        : undefined;
    return {
      text: heading === label ? '[À compléter]' : `${label}\n[À compléter]`,
      unresolved: true,
    };
  });
  return {
    parts,
    text: parts.map((part) => part.text).join(''),
    invalidFields,
  };
};

export const serializeDraft = (version: string, values: FieldValues) =>
  JSON.stringify({ version, values });

export const restoreDraft = (
  serialized: string | null,
  version: string,
  fields: FieldDefinition[],
): FieldValues => {
  if (!serialized) return {};
  let draft: unknown;
  try {
    draft = JSON.parse(serialized);
  } catch {
    return {};
  }
  if (!isRecord(draft) || draft.version !== version || !isRecord(draft.values))
    return {};
  const values: FieldValues = {};
  for (const field of fields) {
    const value = ownValue(draft.values, field.name);
    if (allowedValue(field, value)) values[field.name] = value;
  }
  return values;
};
