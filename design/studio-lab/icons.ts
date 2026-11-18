import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const iconNames = [
  'search',
  'bookmark',
  'arrow-up-right',
  'arrow-right',
  'arrow-left',
  'check',
  'copy',
  'sliders-horizontal',
  'sun',
  'moon',
  'route',
  'scan',
  'git-pull-request',
  'bug',
  'gauge',
  'list-checks',
  'square-terminal',
  'telescope',
  'braces',
  'crosshair',
  'focus',
  'eraser',
  'link',
  'undo-2',
  'x',
  'keyboard',
  'circle-dot',
  'pencil',
  'file-text',
  'panels-top-left',
  'chevrons-up-down',
  'square-pen',
];
export const readVolumeIcons = async () =>
  Object.fromEntries(
    await Promise.all(
      iconNames.map(async (name) => {
        const source = await readFile(
          fileURLToPath(import.meta.resolve('@lucide/astro/icons/' + name)),
          'utf8',
        );
        const literal = /const iconData: LucideIconData = (\{[^\n]+\});/.exec(
          source,
        );
        if (!literal) throw new Error('Unknown icon format for ' + name);
        const nodes: [string, Record<string, string>][] = JSON.parse(
          literal[1]!,
        ).node;
        return [
          name,
          nodes
            .map(
              ([tag, attrs]) =>
                '<' +
                tag +
                ' ' +
                Object.entries(attrs)
                  .map(([key, val]) => key + '="' + val + '"')
                  .join(' ') +
                '/>',
            )
            .join(''),
        ];
      }),
    ),
  );
