import { createHash } from 'node:crypto';
import type { CollectionEntry } from 'astro:content';
import { parseTemplate } from './template.ts';

type Source = {
  file: string;
  body: string;
  data: CollectionEntry<'prompts'>['data'];
};

const parsePrompt = ({ file, body, data }: Source) => {
  try {
    const template = parseTemplate(body, data.fields);
    const fieldRules = template.fields.map(
      ({ name, choices, checkedText, optionalPrefix, repeatable }) => [
        name,
        choices ? [...choices].sort() : (checkedText ?? null),
        ...(optionalPrefix === undefined ? [] : [optionalPrefix]),
        ...(repeatable ? [true] : []),
      ],
    );
    const version = createHash('sha256')
      .update(JSON.stringify([body, fieldRules]))
      .digest('hex');
    const url = `/prompts/${data.slug}/`;
    return {
      ...data,
      descriptionParagraphs: data.description
        .split(/\n\s*\n/)
        .map((paragraph) => paragraph.replace(/\s+/g, ' ')),
      body,
      fields: template.fields,
      template,
      version,
      url,
      rawUrl: `${url}prompt.txt`,
    };
  } catch (cause) {
    throw new Error(
      `${file}: ${cause instanceof Error ? cause.message : String(cause)}`,
      { cause },
    );
  }
};

export type Prompt = ReturnType<typeof parsePrompt>;

export const compileCatalog = (sources: Source[]): Prompt[] => {
  const identifiers = new Set<string>();
  const slugs = new Set<string>();
  return sources
    .map((source) => {
      const { id, slug } = source.data;
      if (identifiers.has(id))
        throw new Error(`${source.file}: duplicate prompt id "${id}".`);
      if (slugs.has(slug))
        throw new Error(`${source.file}: duplicate prompt slug "${slug}".`);
      identifiers.add(id);
      slugs.add(slug);
      return parsePrompt(source);
    })
    .sort((first, second) => first.id.localeCompare(second.id, 'en'));
};

export const getPrompts = async (): Promise<Prompt[]> => {
  const { getCollection } = await import('astro:content');
  const entries = await getCollection('prompts');
  return compileCatalog(
    entries.map(({ data, body, id }) => ({ data, body: body ?? '', file: id })),
  );
};
