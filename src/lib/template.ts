export type FieldMetadata = {
  label?: string;
  help?: string;
  choices?: string[];
  choiceLabels?: Record<string, string>;
  emptyChoiceLabel?: string;
  commandTabs?: true;
  optionalPrefix?: string;
  repeatable?: true;
  checkedText?: string;
};

export type FieldDefinition = FieldMetadata & { name: string; label: string };
type FieldValue = string | boolean | string[];
export type FieldValues = Record<string, FieldValue>;
export type TemplatePart =
  | { kind: 'text'; text: string; skillName?: true }
  | { kind: 'field'; name: string };
export type ParsedTemplate = {
  fields: FieldDefinition[];
  parts: TemplatePart[];
};

export const requiresAnswer = (field: FieldDefinition) =>
  !field.commandTabs &&
  field.checkedText === undefined &&
  field.optionalPrefix === undefined;

const fieldName = /^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/;
const isNonblank = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0;
const isTextList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((entry) => typeof entry === 'string');
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const ownValue = <T>(record: Record<string, T>, name: string): T | undefined =>
  Object.prototype.hasOwnProperty.call(record, name) ? record[name] : undefined;

export const choiceLabel = ({ choiceLabels }: FieldDefinition, value: string) =>
  (choiceLabels && ownValue(choiceLabels, value)) ?? value;

const defineField = (
  name: string,
  metadata: FieldMetadata = {},
): FieldDefinition => {
  for (const key of ['label', 'help'] as const) {
    if (metadata[key] !== undefined && !isNonblank(metadata[key])) {
      throw new Error(`Field "${name}" must have a nonblank ${key}.`);
    }
  }

  const { choiceLabels, emptyChoiceLabel, checkedText, optionalPrefix } =
    metadata;
  const choices =
    metadata.choices ?? (choiceLabels && Object.keys(choiceLabels));
  if (
    metadata.repeatable &&
    (optionalPrefix === undefined ||
      choices !== undefined ||
      checkedText !== undefined)
  )
    throw new Error(`Field "${name}" must be optional text to be repeatable.`);
  if (
    emptyChoiceLabel !== undefined &&
    (!isNonblank(emptyChoiceLabel) || !choices || optionalPrefix === undefined)
  )
    throw new Error(
      `Field "${name}" needs an optional select for a nonblank emptyChoiceLabel.`,
    );
  if (
    metadata.commandTabs &&
    (!choices || choices.length < 2 || optionalPrefix !== undefined)
  )
    throw new Error(
      `Field "${name}" needs at least two command tab choices and no optional prefix.`,
    );
  if (checkedText !== undefined) {
    if (!isNonblank(checkedText))
      throw new Error(`Field "${name}" must have nonblank checkedText.`);
    if (choices !== undefined || optionalPrefix !== undefined)
      throw new Error(
        `Field "${name}" cannot combine checkedText with choices or optionalPrefix.`,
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
    if (
      choiceLabels &&
      Object.entries(choiceLabels).some(
        ([value, label]) => !choices.includes(value) || !isNonblank(label),
      )
    ) {
      throw new Error(
        `Field "${name}" needs a nonblank label for a permitted choice.`,
      );
    }
  }

  const label =
    metadata.label ??
    (name.charAt(0).toUpperCase() + name.slice(1)).replaceAll('_', ' ');
  return { ...metadata, ...(choices && { choices }), name, label };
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
    if (
      fields.get(name)?.commandTabs &&
      (parts[0]?.kind !== 'field' || parts[0].name !== name)
    )
      throw new Error(`Command tab field "${name}" must start the template.`);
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
): value is FieldValue => {
  if (field.repeatable) return isTextList(value);
  if (field.checkedText !== undefined) return typeof value === 'boolean';
  return (
    typeof value === 'string' &&
    (!field.choices || field.choices.includes(value))
  );
};

export const renderTemplate = (
  template: ParsedTemplate,
  values: FieldValues,
) => {
  const replacements = new Map<string, string>();
  const fields = new Map(template.fields.map((field) => [field.name, field]));
  const invalidFields: string[] = [];
  for (const field of template.fields) {
    const input = ownValue(values, field.name);
    const value =
      field.repeatable && isTextList(input)
        ? input.filter(isNonblank).join('\n\n')
        : input;
    if (field.checkedText !== undefined) {
      replacements.set(field.name, value === true ? field.checkedText : '');
    } else if (field.commandTabs && (value === undefined || value === '')) {
      replacements.set(field.name, field.choices![0]!);
    } else if (
      field.optionalPrefix !== undefined &&
      (value === undefined || (typeof value === 'string' && !value.trim()))
    ) {
      replacements.set(field.name, '');
    } else if (isNonblank(value) && allowedValue(field, input)) {
      replacements.set(field.name, (field.optionalPrefix ?? '') + value);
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
    const { label, commandTabs } = fields.get(part.name)!;
    if (text !== undefined)
      return {
        text,
        unresolved: false,
        ...(commandTabs && { skillName: true as const }),
      };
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
