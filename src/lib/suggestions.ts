type SuggestionSettings = { repository?: string; site?: string };

export const buildSuggestionUrl = (
  title: string,
  path: string,
  { repository, site }: SuggestionSettings,
): string | undefined => {
  if (
    !site ||
    !repository ||
    !/^\/prompts\/[a-z][a-z0-9]*(?:-[a-z0-9]+)*\/$/.test(path)
  )
    return;
  if (!/^https:\/\/github\.com\/[a-z\d-]+\/[\w.-]+\/?$/i.test(repository))
    return;
  if (!URL.canParse(site)) return;
  const origin = new URL(site);
  if (origin.protocol !== 'https:' || origin.href !== origin.origin + '/')
    return;
  const draft = new URL(repository);
  if (draft.pathname.split('/').filter(Boolean).length !== 2) return;
  draft.pathname = draft.pathname.replace(/\/$/, '') + '/issues/new';
  draft.search = new URLSearchParams({
    title,
    body: new URL(path, origin).href,
  }).toString();
  return draft.href;
};
