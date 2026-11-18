import { restoreWorkshopPassages, type Passage } from '../lib/authoring.ts';

type WorkshopDraft = { source: string; passages: Passage[] };

const key = 'prompt-library:workshop-draft';

export const workshopRetention =
  'La consigne et les liaisons restent disponibles après actualisation, jusqu’à la fermeture de cet onglet.';
export const workshopRetentionFailure =
  'Le navigateur n’a pas enregistré le brouillon. Gardez cette page ouverte pour conserver la consigne et les liaisons.';

export const readWorkshopDraft = (): {
  available: boolean;
  draft?: WorkshopDraft;
} => {
  let stored: string | null;
  try {
    stored = sessionStorage.getItem(key);
  } catch {
    return { available: false };
  }
  if (!stored) return { available: true };
  try {
    const parsed = JSON.parse(stored) as Partial<WorkshopDraft> | null;
    if (typeof parsed?.source !== 'string') return { available: true };
    const { source } = parsed;
    const passages = Array.isArray(parsed.passages)
      ? restoreWorkshopPassages(source, parsed.passages)
      : [];
    return { available: true, draft: { source, passages } };
  } catch {
    return { available: true };
  }
};

export const writeWorkshopDraft = (draft: WorkshopDraft) => {
  try {
    sessionStorage.setItem(key, JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
};
