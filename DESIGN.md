---
name: Prompt Library
description: An index of working prompts, with a preparation sheet and a workshop for making new models.
colors:
  primary: '#a13c1d'
  primary-content: '#faf8f2'
  secondary: '#585b50'
  accent: '#f4e3d3'
  accent-content: '#883416'
  base-100: '#faf8f2'
  base-200: '#efede4'
  base-content: '#23271f'
  neutral: '#23271f'
  neutral-content: '#faf8f2'
  field-surface: '#fffefa'
  print-green: '#315846'
  error: '#8e2927'
  source-ground: '#20261f'
  source-ink: '#f4f0e2'
  source-emphasis: '#ffb47e'
  primary-dark: '#ffa578'
  primary-content-dark: '#2d1f13'
  secondary-dark: '#bdc2b4'
  accent-dark: '#483326'
  accent-content-dark: '#ffc299'
  base-100-dark: '#1c201c'
  base-200-dark: '#262b25'
  base-content-dark: '#f3efe3'
  neutral-dark: '#474c42'
  neutral-content-dark: '#f3efe3'
  field-surface-dark: '#232822'
  print-green-dark: '#a7ceaa'
  error-dark: '#ffb7a4'
typography:
  headline:
    fontFamily: Newsreader Variable, Georgia, serif
    fontWeight: 480
    lineHeight: 1.02
    letterSpacing: -0.035em
  catalogue-headline:
    fontFamily: Newsreader Variable, Georgia, serif
    fontWeight: 480
    lineHeight: 1.02
    letterSpacing: -0.035em
  index-title:
    fontFamily: Inter Variable, Inter, system-ui, sans-serif
    fontWeight: 570
    lineHeight: 1.2
    letterSpacing: -0.03em
  compact-headline:
    fontFamily: Newsreader Variable, Georgia, serif
    fontSize: 2rem
    fontWeight: 480
    lineHeight: 1.02
  lead:
    fontFamily: Inter Variable, Inter, system-ui, sans-serif
    fontWeight: 400
  section-title:
    fontFamily: Inter Variable, Inter, system-ui, sans-serif
    fontSize: 1.25rem
    fontWeight: 650
    lineHeight: 1.25
    letterSpacing: -0.02em
  editorial-section:
    fontFamily: Newsreader Variable, Georgia, serif
    fontWeight: 520
    lineHeight: 1.15
    letterSpacing: -0.025em
  body:
    fontFamily: Inter Variable, Inter, system-ui, sans-serif
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: Inter Variable, Inter, system-ui, sans-serif
    fontSize: 1rem
    fontWeight: 500
    lineHeight: 1.4
  small-body:
    fontSize: 0.875rem
  caption:
    fontSize: 0.8125rem
  markdown-source:
    fontFamily: ui-monospace, SFMono-Regular, Consolas, monospace
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.65
  volume-body:
    fontFamily: Instrument Sans, system-ui, sans-serif
  volume-technical:
    fontFamily: Geist Mono, ui-monospace, monospace
  cadence-study:
    fontFamily: Geist, system-ui, sans-serif
rounded:
  ui: 4px
spacing:
  gap-1: 0.5rem
  gap-2: 1rem
  gap-3: 1.5rem
  gap-4: 2rem
components:
  button-primary:
    backgroundColor: '{colors.primary}'
    textColor: '{colors.primary-content}'
    rounded: '{rounded.ui}'
    padding: 0.5rem 1rem
  button-ghost:
    textColor: '{colors.base-content}'
    rounded: '{rounded.ui}'
    padding: 0.5rem 1rem
  site-navigation:
    textColor: '{colors.secondary}'
    typography: '{typography.small-body}'
  category-selected:
    backgroundColor: '{colors.neutral}'
    textColor: '{colors.neutral-content}'
    rounded: '{rounded.ui}'
  index-entry:
    textColor: '{colors.base-content}'
    typography: '{typography.index-title}'
  text-entry:
    backgroundColor: '{colors.field-surface}'
    textColor: '{colors.base-content}'
    rounded: '{rounded.ui}'
    padding: 0.5rem 0.75rem
  passage-link:
    textColor: '{colors.base-content}'
    typography: '{typography.small-body}'
  prompt-preview:
    backgroundColor: '{colors.field-surface}'
    textColor: '{colors.base-content}'
    rounded: '{rounded.ui}'
    typography: '{typography.markdown-source}'
  page:
    backgroundColor: '{colors.base-100}'
    textColor: '{colors.base-content}'
  index-hover:
    backgroundColor: '{colors.base-200}'
  entry-category:
    textColor: '{colors.print-green}'
    typography: '{typography.caption}'
  copy-confirmed:
    backgroundColor: '{colors.accent}'
    textColor: '{colors.accent-content}'
  error-feedback:
    textColor: '{colors.error}'
    typography: '{typography.small-body}'
  command-panel:
    backgroundColor: '{colors.source-ground}'
    textColor: '{colors.source-ink}'
  command-tab-underline:
    backgroundColor: '{colors.source-emphasis}'
  button-primary-dark:
    backgroundColor: '{colors.primary-dark}'
    textColor: '{colors.primary-content-dark}'
  button-ghost-dark:
    textColor: '{colors.base-content-dark}'
  site-navigation-dark:
    textColor: '{colors.secondary-dark}'
  category-selected-dark:
    backgroundColor: '{colors.neutral-dark}'
    textColor: '{colors.neutral-content-dark}'
  index-entry-dark:
    textColor: '{colors.base-content-dark}'
  text-entry-dark:
    backgroundColor: '{colors.field-surface-dark}'
    textColor: '{colors.base-content-dark}'
  passage-link-dark:
    textColor: '{colors.base-content-dark}'
  prompt-preview-dark:
    backgroundColor: '{colors.field-surface-dark}'
    textColor: '{colors.base-content-dark}'
  page-dark:
    backgroundColor: '{colors.base-100-dark}'
    textColor: '{colors.base-content-dark}'
  index-hover-dark:
    backgroundColor: '{colors.base-200-dark}'
  entry-category-dark:
    textColor: '{colors.print-green-dark}'
  copy-confirmed-dark:
    backgroundColor: '{colors.accent-dark}'
    textColor: '{colors.accent-content-dark}'
  error-feedback-dark:
    textColor: '{colors.error-dark}'
---

# Prompt Library design system

## Overview

**Fichier d’atelier**

A vermilion drawer filled with paper index cards introduces the catalogue. A reader compares tasks across ruled entries, prepares a prompt on a sheet with its fields and result, and can open the workshop to turn a passage into a reusable field.

- Warm paper, green-black ink and a vermilion action color.
- Newsreader headings, Inter controls and monospace source text.
- Ruled entries with full outcomes and independent bookmarks.

## Colors

Use the semantic pairs in `src/styles/themes.css`. Frontmatter keys ending in `-dark` describe the dark theme. Vermilion marks actions and focus, its brighter signal underlines the current page, and terracotta highlights passages and unresolved values. Print green identifies categories and the workshop example field. Distinguish page, sheet, field and divider with the paper tones. Field outlines, dividers and active underlines use `--field-border`, `--color-base-300` and `--signal`. The command console uses the fixed palette in `src/styles/app.css` in both themes.

## Typography

The shared layout loads the self-hosted Newsreader weight axis from Fontsource. Its Latin weight-axis file is 58,084 bytes in version 5.3.0. Page titles use compact leading. The catalogue switches from `--type-catalogue-headline` to `--type-mobile-headline` on small screens. At a 17rem container width it uses `--type-compact-headline` and gives the title the space occupied by the drawer. Other pages use `--type-headline`.

Catalogue and prompt introductions share `--type-lead`. Use `--type-section-title` for standard 1.25rem headings and narrow index titles. Major working sections use the fluid Newsreader subheads. Pair medium Inter task names with regular outcomes and tabular counts. Markdown preserves whitespace and wraps at 72 characters. Source and free editor disable ligatures. The workshop trial uses prose typography.

## Layout

A shared 88rem container has 16–64px side gutters.

- **Catalogue.** Place search with the heading and illustration. Below the filters, wide rows align outcome, field count and bookmark with the task name. On narrow screens use a category select and put the outcome below the title.
- **Preparation.** Place the jump links beside the catalogue return, followed by title and lead. Extra paragraphs open separately. The tools disclosure starts open on wide screens and collapsed at 52rem and below, where fields precede the preview. Keep privacy after the fields and the return link after the preview. Field-free prompts use one column. Desktop source scrolls by keyboard up to 28rem or 55% of the viewport height.
- **Workshop.** Use Champs, Essai and Export as anchor labels. Stack source above trial on narrow screens. The trial scrolls up to 20rem or 45% of viewport height.
- **Supporting pages.** Privacy and legal notices use one ruled column up to 62ch. Privacy includes a contents list. The 404 pairs the status number with a catalogue link.

## Elevation & Depth

Index entries share a surface and a fine rule. Working previews have a heavier top rule and a second paper tone. The saved shortcuts use the menu shadow where they overlap the index.

## Shapes

Use the common radius for fields, buttons and source frames. Keep rows flush with their section. The circular theme control and bookmark have distinct silhouettes. Use Lucide for interface icons and underlines for prose links.

## Components

- **Navigation.** Keep Catalogue and Atelier in the header, with an underline and `aria-current` on the active page. Keep the skip link and shared footer. External links announce the new tab.
- **Index.** In « Répertoire », a title link covers the row. Its inset outline and forward arrow point to the prompt. The bookmark has its own target and pressed state. « Mes favoris » includes empty, favorite and last-copy states. Escape focuses its summary.
- **Fields.** Use meaningful legends, optional labels and numbered sources. Focus the new source after adding one or a surviving source after removal. Keep each skill’s installation and source actions beside its name.
- **Copy.** Keep the Markdown caption outside the selectable text. Client commands have keyboard-operable tabs. Confirm clipboard success with a check and « Prompt copié » at the action. Keep manual selection and failure feedback beside it.
- **Passages.** The empty workshop pairs a passage with its placeholder. Trying the example selects its relevant words. Activating an association restores the exact source selection.
- **Feedback.** Use `--feedback-time` for borders. The entry arrow, bookmark, association reveal and copy check use `--motion-reveal` and `--ease-settle`. Reduced motion resolves states immediately. Default focus uses a 2px outline and 3px offset. Use inset outlines for bounded source and row targets. Preserve indicators in forced colors.

## Do's and Don'ts

- **Do** show the first authored paragraph and field count when a reader is choosing a prompt.
- **Do** preserve exact whitespace and selectable source text during editing and copying.
- **Do** identify a possible example result and let the reader try its input.
- **Don't** clip an outcome to make adjacent entries the same height.
- **Don't** move an entry when its bookmark changes state.
- **Don't** rely on color alone to confirm copying or identify a field association.

## Volume home

The public home uses the Volume compact catalogue, document-first studio and inline workshop. Their graphite and porcelain surfaces, Instrument Sans hierarchy, procedural objects and motion specification are documented in the [Volume design study](design/studio-lab/README.md#volume-compact). The earlier tokens apply to detailed prompt pages, the advanced catalogue and the full authoring workshop.

Volume acknowledges a new workshop binding with one local accent across the source quote, the corresponding preview occurrence and the trial field label. A 160 ms accent starts on each target 44 ms apart. The matching label and borders persist with or without motion. Keyboard activation focuses the trial input immediately. Pointer activation focuses its label and leaves text entry to the user.

The studio reserves room at the copy action for « Brouillon copié » and « Copié ». The live status describes any missing fields without shifting the document. The preview exposes authored Markdown headings through its document outline. Retouches stay with their prompt while the page is open and can be reset to the parameter-generated document. Escape exits concentration after any open dialog has closed.

The document preview gives section variables a full-width row and wraps long answers inside it. Variables embedded in prose or in a command follow the inline flow. The document toolbar uses the same control style for concentration and for clearing or restoring parameter answers.
