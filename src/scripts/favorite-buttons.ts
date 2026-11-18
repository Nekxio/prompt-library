import { promptPreferences } from '../lib/prompt-preferences';

const displayFavorite = (button: HTMLButtonElement, pressed: boolean) => {
  button.setAttribute('aria-pressed', String(pressed));
  button.title = pressed ? 'Retirer des favoris' : 'Ajouter aux favoris';
};

export const activateFavoriteButtons = (
  root: ParentNode,
  onSync?: () => void,
) => {
  const buttons = root.querySelectorAll<HTMLButtonElement>('[data-favorite]');
  const sync = () => {
    for (const button of buttons) {
      displayFavorite(
        button,
        promptPreferences.isFavorite(button.dataset.favorite!),
      );
    }
    onSync?.();
  };
  sync();
  for (const button of buttons) {
    button.hidden = false;
    button.addEventListener('click', () => {
      displayFavorite(
        button,
        promptPreferences.toggleFavorite(button.dataset.favorite!),
      );
      onSync?.();
    });
  }
  window.addEventListener('storage', sync);
  window.addEventListener('pageshow', sync);
};
