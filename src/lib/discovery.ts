export interface CatalogFilters {
  query: string;
  category: string;
}

export interface SearchablePrompt {
  title: string;
  aliases?: readonly string[];
  description: string;
  body: string;
  category: string;
}

const normalize = (value: string) =>
  value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLocaleLowerCase('fr')
    .replaceAll('œ', 'oe')
    .trim();

const searchFields = (prompt: SearchablePrompt) =>
  [
    prompt.title,
    prompt.aliases?.join(' ') ?? '',
    prompt.description,
    prompt.body,
  ].map(normalize);

const searchWords = (query: string) =>
  new Set(normalize(query).match(/[\p{L}\p{N}#+]+/gu) ?? []);

const relevance = (
  prompt: SearchablePrompt,
  fields: readonly string[],
  filters: CatalogFilters,
  words: ReadonlySet<string>,
) => {
  if (filters.category && filters.category !== prompt.category) return null;
  let score = 0;
  for (const word of words) {
    const field = fields.findIndex((value) => value.includes(word));
    if (field === -1) return null;
    score += fields.length - field;
  }
  return score;
};

export const matchesFilters = (
  prompt: SearchablePrompt,
  filters: CatalogFilters,
) =>
  relevance(
    prompt,
    searchFields(prompt),
    filters,
    searchWords(filters.query),
  ) !== null;

export const createCatalogSearch = <T extends SearchablePrompt>(
  prompts: readonly T[],
) => {
  const index = prompts.map((prompt) => ({
    prompt,
    fields: searchFields(prompt),
  }));
  return (filters: CatalogFilters): T[] => {
    const words = searchWords(filters.query);
    return index
      .flatMap(({ prompt, fields }) => {
        const score = relevance(prompt, fields, filters, words);
        return score === null ? [] : [{ prompt, score }];
      })
      .sort((first, second) => second.score - first.score)
      .map(({ prompt }) => prompt);
  };
};

export const readCatalogCategory = (url: URL) =>
  url.searchParams.get('category') ?? '';

export const writeCatalogCategory = (
  url: URL,
  category = readCatalogCategory(url),
) => {
  const result = new URL(url);
  result.searchParams.delete('q');
  result.searchParams.delete('agent');
  if (category) result.searchParams.set('category', category);
  else result.searchParams.delete('category');
  return result;
};

const number = new Intl.NumberFormat('fr');
const plural = new Intl.PluralRules('fr');
export const formatCount = (count: number) =>
  plural.select(count) === 'one'
    ? `${number.format(count)} prompt`
    : `${number.format(count)} prompts`;
