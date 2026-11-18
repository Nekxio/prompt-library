export const categories = [
  { id: 'developpement', label: 'Développement' },
  { id: 'enseignement', label: 'Enseignement' },
  { id: 'redaction', label: 'Rédaction' },
  { id: 'recherche', label: 'Recherche et analyse' },
  { id: 'organisation', label: 'Organisation' },
  { id: 'creation-visuelle', label: 'Création visuelle' },
] as const;

export const agents = [
  { id: 'codex', label: 'Codex' },
  { id: 'claude', label: 'Claude' },
  { id: 'copilot', label: 'Copilot' },
] as const;

export type CategoryId = (typeof categories)[number]['id'];
export type AgentId = (typeof agents)[number]['id'];
