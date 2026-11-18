import { markdownPreview } from '../lib/markdown-preview';
import {
  renderTemplate,
  type FieldValues,
  type ParsedTemplate,
} from '../lib/template';

export const renderPreview = (
  preview: HTMLElement,
  template: ParsedTemplate,
  values: FieldValues,
) => {
  const result = renderTemplate(template, values);
  const parts: ReturnType<typeof markdownPreview> = preview.hasAttribute(
    'data-markdown',
  )
    ? markdownPreview(result.parts)
    : result.parts;
  const fragment = document.createDocumentFragment();
  for (const { text, unresolved, syntax } of parts) {
    const content = unresolved
      ? document.createElement('mark')
      : document.createTextNode(text);
    if (unresolved) content.textContent = text;
    if (syntax) {
      const span = document.createElement('span');
      span.className = `markdown-${syntax}`;
      span.append(content);
      fragment.append(span);
    } else {
      fragment.append(content);
    }
  }
  preview.querySelector('code')!.replaceChildren(fragment);
  return result;
};
