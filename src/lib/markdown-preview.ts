import type { renderTemplate } from './template.ts';

type PreviewPart = ReturnType<typeof renderTemplate>['parts'][number];
type MarkdownSyntax = 'heading' | 'marker' | 'fence' | 'skill';
type MarkdownPart<Part extends PreviewPart> = Part & {
  syntax?: MarkdownSyntax;
};

const fenceDelimiter = /^ {0,3}(`{3,}|~{3,})(.*)$/;
const heading = /^ {0,3}#{1,6}(?=[ \t]|$)/;
const listOrQuoteMarker = /^ {0,3}(?:(?:[-+*]|\d{1,9}[.)])(?=[ \t]|$)|>+)/;

export const markdownPreview = <Part extends PreviewPart>(
  parts: Part[],
): MarkdownPart<Part>[] => {
  const source = parts.map(({ text }) => text).join('');
  const output: MarkdownPart<Part>[] = [];
  let cursor = 0;
  let partIndex = 0;
  let partOffset = 0;
  let openFence = '';

  const appendThrough = (end: number, syntax?: MarkdownSyntax) => {
    while (cursor < end) {
      const part = parts[partIndex]!;
      const { text, skillName } = part;
      const length = Math.min(end - cursor, text.length - partOffset);
      if (length > 0) {
        output.push({
          ...part,
          text: text.slice(partOffset, partOffset + length),
          syntax: skillName ? 'skill' : syntax,
        });
      }
      cursor += length;
      partOffset += length;
      if (partOffset === text.length) {
        partIndex++;
        partOffset = 0;
      }
    }
  };

  for (const { 0: line, index } of source.matchAll(/[^\r\n]+/g)) {
    const [, delimiter = '', info = ''] = line.match(fenceDelimiter) ?? [];
    let syntax: MarkdownSyntax;
    let length = line.length;
    if (openFence) {
      if (!delimiter.startsWith(openFence) || !/^[ \t]*$/.test(info)) continue;
      openFence = '';
      syntax = 'fence';
    } else if (delimiter && (delimiter[0] === '~' || !info.includes('`'))) {
      openFence = delimiter;
      syntax = 'fence';
    } else if (heading.test(line)) {
      syntax = 'heading';
    } else {
      const marker = line.match(listOrQuoteMarker)?.[0];
      if (!marker) continue;
      length = marker.length;
      syntax = 'marker';
    }
    appendThrough(index);
    appendThrough(index + length, syntax);
  }
  appendThrough(source.length);
  return output;
};
