import { concept, get } from './ui.ts';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
export const relaxed = () => reduced.matches;
const running = new Map<Element, Animation>();
const curve = 'cubic-bezier(.2,.8,.2,1)';
const settle = 'cubic-bezier(.18,.93,.28,1.08)';
const times = { response: 160, layout: 230, passage: 320 };
const animate = (
  element: Element,
  frames: Keyframe[],
  duration: number,
  easing = curve,
  delay = 0,
) => {
  running.get(element)?.cancel();
  if (relaxed() || !element.animate || document.hidden) return;
  const animation = element.animate(frames, { duration, easing, delay });
  running.set(element, animation);
  const end = () => {
    if (running.get(element) === animation) running.delete(element);
  };
  animation.onfinish = end;
  animation.oncancel = end;
  return animation;
};
const stop = () => {
  for (const animation of running.values()) animation.cancel();
  running.clear();
};
reduced.addEventListener('change', stop);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stop();
});
const artifacts = new Map<HTMLElement, () => void>();
const clearArtifacts = () => {
  for (const finish of [...artifacts.values()]) finish();
};
const overlay = (el: HTMLElement, duration: number, frames: Keyframe[]) => {
  el.setAttribute('aria-hidden', 'true');
  el.inert = true;
  el.style.pointerEvents = 'none';
  el.style.margin = '0';
  document.body.append(el);
  const animation = el.animate(frames, { duration, easing: curve });
  const done = () => {
    if (!artifacts.delete(el)) return;
    el.remove();
  };
  artifacts.set(el, done);
  animation.onfinish = done;
  animation.oncancel = done;
};
reduced.addEventListener('change', clearArtifacts);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) clearArtifacts();
});
export const positions = (parent: Element) =>
  new Map(
    Array.from(
      parent.querySelectorAll<HTMLElement>('[data-layout-id]'),
      (el) => [el.dataset.layoutId!, { box: el.getBoundingClientRect(), el }],
    ),
  );
export const arrange = (
  parent: Element,
  before: ReturnType<typeof positions>,
) => {
  clearArtifacts();
  if (relaxed() || !parent.animate) return;
  const entries = Array.from(
    parent.querySelectorAll<HTMLElement>('[data-layout-id]'),
    (el) => ({ el, box: el.getBoundingClientRect() }),
  );
  for (const { el, box } of entries) {
    const id = el.dataset.layoutId!,
      previous = before.get(id);
    if (!previous) {
      animate(
        el,
        [
          { opacity: 0.55, transform: 'translateY(4px)' },
          { opacity: 1, transform: 'none' },
        ],
        times.response,
      );
      continue;
    }
    before.delete(id);
    const x = previous.box.left - box.left,
      y = previous.box.top - box.top;
    if (Math.abs(x) + Math.abs(y) > 1)
      animate(
        el,
        [
          { transform: 'translate(' + x + 'px,' + y + 'px)' },
          { transform: 'none' },
        ],
        times.layout,
      );
  }
  for (const { box, el } of before.values()) {
    if (box.bottom < 0 || box.top > innerHeight) continue;
    const ghost = el.cloneNode(true) as HTMLElement;
    ghost.removeAttribute('data-layout-id');
    for (const attr of ['data-prompt-id', 'data-save'])
      ghost
        .querySelectorAll('[' + attr + ']')
        .forEach((child) => child.removeAttribute(attr));
    Object.assign(ghost.style, {
      position: 'fixed',
      zIndex: '2',
      left: box.left + 'px',
      top: box.top + 'px',
      width: box.width + 'px',
      height: box.height + 'px',
    });
    overlay(ghost, 105, [{ opacity: 0.65 }, { opacity: 0 }]);
  }
};
const openAperture = 'inset(0 0 0 0 round 0px)';
const slitAperture = 'inset(30% 41% 30% 41% round 6px)';
const closedAperture = 'inset(48% 49% 48% 49% round 3px)';
const diaphragm = () =>
  concept === 'volume' ||
  (concept === 'compact' &&
    new URLSearchParams(location.search).get('transition') === 'diaphragme');
export const closeMaterial = (source: HTMLElement | null) => {
  if (!diaphragm() || !source) return;
  const box = source.getBoundingClientRect();
  if (box.bottom <= 0 || box.top >= innerHeight) return;
  return animate(
    source,
    [
      { clipPath: openAperture },
      { clipPath: slitAperture, offset: 0.6 },
      { clipPath: closedAperture },
    ],
    105,
    'cubic-bezier(.42,.05,.74,.57)',
  );
};
export const join = (target: HTMLElement | null, origin?: DOMRect) => {
  clearArtifacts();
  if (!target) return;
  if (concept === 'compact' && !diaphragm()) {
    if (
      !origin ||
      relaxed() ||
      document.documentElement.dataset.objects === 'off'
    )
      return;
    const dest = target.getBoundingClientRect();
    const x = origin.x + origin.width / 2 - dest.x - dest.width / 2,
      y = origin.y + origin.height / 2 - dest.y - dest.height / 2;
    const distance = Math.hypot(x, y);
    if (distance < 1 || dest.bottom <= 0 || dest.top >= innerHeight) return;
    const factor = Math.min(1, (dest.width * 0.075) / distance);
    const object = target.querySelector('img');
    if (object)
      animate(
        object,
        [
          {
            transform:
              'translate(' +
              x * factor +
              'px,' +
              y * factor +
              'px) scale(.965)',
          },
          { transform: 'none' },
        ],
        195,
      );
    return;
  }
  if (diaphragm()) {
    animate(
      target,
      [
        { clipPath: closedAperture },
        { clipPath: slitAperture, offset: 0.32 },
        { clipPath: openAperture },
      ],
      185,
    );
  } else {
    animate(
      target,
      [{ clipPath: 'inset(0 90% 0 0)' }, { clipPath: 'inset(0)' }],
      times.layout,
    );
    const heading = document.querySelector<HTMLElement>('.title-line');
    if (heading)
      animate(
        heading,
        [{ transform: 'translateX(-4px)' }, { transform: 'none' }],
        times.response,
      );
  }
};
let bindingTrace: (Animation | undefined)[] = [];
export const clearBindingTrace = () => {
  bindingTrace.forEach((animation) => animation?.cancel());
  bindingTrace = [];
};
export const traceBinding = (targets: HTMLElement[]) => {
  clearBindingTrace();
  if (relaxed()) return;
  const rest = targets.map(
    (target) => getComputedStyle(target).backgroundColor,
  );
  bindingTrace = targets.map((target, index) =>
    animate(
      target,
      [
        {
          backgroundColor:
            'color-mix(in srgb, var(--signature) 24%, var(--panel))',
        },
        { backgroundColor: rest[index] },
      ],
      times.response,
      curve,
      index * 44,
    ),
  );
};
export const signal = (
  element: HTMLElement | null,
  kind: 'link' | 'copy' | 'save',
) => {
  if (!element) return;
  const graphic = element.querySelector<HTMLElement>('svg') ?? element;
  if (kind === 'save')
    animate(
      graphic,
      [
        { transform: 'scaleY(.75)' },
        { transform: 'scaleY(1.09)', offset: 0.63 },
        { transform: 'none' },
      ],
      times.layout,
      settle,
    );
  else if (kind === 'link') {
    const frames =
      concept === 'volume'
        ? [{ outlineOffset: '7px' }, { outlineOffset: '2px' }]
        : [
            { backgroundColor: 'var(--accent-2)', color: 'var(--on)' },
            { backgroundColor: 'var(--tint)', color: 'var(--ink)' },
          ];
    animate(element, frames, times.layout);
  } else {
    animate(
      graphic,
      [
        { transform: 'scale(.68) rotate(-17deg)' },
        { transform: 'scale(1.06)', offset: 0.62 },
        { transform: 'none' },
      ],
      times.passage,
      settle,
    );
    const line = document.querySelector<HTMLElement>('.copy-signal');
    if (line && concept !== 'cadence')
      animate(
        line,
        [
          { transform: 'scaleX(0)', opacity: 1 },
          { transform: 'scaleX(1)', opacity: 0.9, offset: 0.65 },
          { transform: 'scaleX(1)', opacity: 0 },
        ],
        times.passage,
      );
  }
};
const preferenceKey = (key: string) => {
  if (!document.documentElement.hasAttribute('data-site'))
    return 'studio-lab.' + key;
  return key === 'theme-compact'
    ? 'prompt-library:appearance'
    : 'prompt-library:' + key;
};
export const readPreference = (key: string) => {
  try {
    return localStorage.getItem(preferenceKey(key));
  } catch {
    return null;
  }
};
export const storePreference = (key: string, value: string) => {
  try {
    localStorage.setItem(preferenceKey(key), value);
  } catch {
    /* Preferences still apply in memory. */
  }
};
let vibration = readPreference('haptics') === 'on';
export const hapticAvailable = () =>
  typeof navigator.vibrate === 'function' &&
  matchMedia('(pointer: coarse)').matches;
export const hapticEnabled = () => vibration;
export const setHaptics = (on: boolean) => {
  vibration = on;
  storePreference('haptics', on ? 'on' : 'off');
};
export const haptic = (intent: 'save' | 'success') => {
  if (
    !vibration ||
    !hapticAvailable() ||
    relaxed() ||
    document.hidden ||
    !navigator.userActivation?.hasBeenActive
  )
    return;
  try {
    navigator.vibrate(intent === 'success' ? 14 : 8);
  } catch {
    /* Visual feedback remains available. */
  }
};
export const transfer = (control: HTMLElement, reveal = control) => {
  control.focus({ preventScroll: true });
  if (
    control.getBoundingClientRect().top <
      (concept === 'compact'
        ? (document.querySelector('.studio-actions')?.getBoundingClientRect()
            .height ?? 0) + 8
        : 0) ||
    reveal.getBoundingClientRect().bottom > innerHeight - 8
  )
    reveal.scrollIntoView({ block: 'center', behavior: 'instant' });
};
export const prefs = () => get<HTMLDialogElement>('#settings');
