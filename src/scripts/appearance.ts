type Appearance = 'system' | 'light' | 'dark';

const appearanceKey = 'prompt-library:appearance';
const readAppearance = (value: unknown): Appearance =>
  value === 'light' || value === 'dark' ? value : 'system';

const activateAppearance = (control: HTMLElement) => {
  const root = document.documentElement;
  const swap = control.querySelector<HTMLInputElement>('.theme-controller')!;
  const scheme = matchMedia('(prefers-color-scheme: dark)');
  let appearance = readAppearance(root.dataset.theme);

  const apply = (value: Appearance) => {
    appearance = value;
    // The checked controller applies dark. The attribute forces light on a dark system.
    if (value === 'light') root.dataset.theme = value;
    else delete root.dataset.theme;
    swap.checked = value === 'dark' || (value === 'system' && scheme.matches);
  };

  const save = (value: Appearance) => {
    root.classList.add('switching-theme');
    apply(value);
    try {
      localStorage.setItem(appearanceKey, value);
    } catch {
      // The active page still applies the choice.
    }
    void root.offsetWidth;
    requestAnimationFrame(() => root.classList.remove('switching-theme'));
  };

  apply(appearance);
  control.hidden = false;
  swap.addEventListener('change', () => save(swap.checked ? 'dark' : 'light'));
  scheme.addEventListener('change', () => {
    if (appearance === 'system') apply(appearance);
  });
  window.addEventListener('storage', ({ key, newValue }) => {
    if (key === appearanceKey || key === null) apply(readAppearance(newValue));
  });
  window.addEventListener('pageshow', ({ persisted }) => {
    if (!persisted) return;
    try {
      apply(readAppearance(localStorage.getItem(appearanceKey)));
    } catch {
      apply(appearance);
    }
  });
};

const control = document.querySelector<HTMLElement>('[data-appearance]');
if (control) activateAppearance(control);
