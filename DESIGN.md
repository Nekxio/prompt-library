---
name: Prompt Library
description: A French working catalogue for finding, adapting and copying a prompt.
colors:
  primary: 'light-dark(#2654d3, #9eb8ff)'
  primary-content: 'light-dark(#ffffff, #111c38)'
  secondary: 'light-dark(#565d6a, #b0b3be)'
  accent: 'light-dark(#e9efff, #262f47)'
  accent-content: 'light-dark(#274fc0, #a1bcff)'
  base-100: 'light-dark(#ffffff, #17181b)'
  base-200: 'light-dark(#f4f5f7, #202125)'
  base-300: 'light-dark(#dce0e7, #383b42)'
  base-content: 'light-dark(#1c2030, #f0f1f4)'
  field-border: 'light-dark(#858c99, #767e8f)'
  error: 'light-dark(#884900, #ffca87)'
  catalogue-banner: 'light-dark(#f0f4fc, #212939)'
  sheet-paper: 'light-dark(#e3edff, #364b79)'
  sheet-ink: 'light-dark(#3466d8, #a2c0ff)'
  sheet-back: 'light-dark(#5381e1, #4164ac)'
typography:
  headline:
    {
      fontFamily: 'Inter Variable, Inter, system-ui, sans-serif',
      fontSize: 2.5rem,
      fontWeight: 650,
    }
  headline-small: { fontSize: 2rem, fontWeight: 650 }
  headline-phone: { fontSize: 1.75rem, fontWeight: 650 }
  catalogue-headline: { fontSize: 2.75rem, fontWeight: 650, lineHeight: 1.12 }
  section-title: { fontSize: 1.25rem, fontWeight: 650 }
  card-title: { fontSize: 1.125rem, fontWeight: 650 }
  body: { fontSize: 1rem, fontWeight: 400, lineHeight: 1.55 }
  label: { fontSize: 1rem, fontWeight: 500 }
  small-body: { fontSize: 0.875rem }
  caption: { fontSize: 0.8125rem }
  markdown-source:
    {
      fontFamily: 'ui-monospace, SFMono-Regular, Consolas, monospace',
      fontSize: 0.875rem,
      fontWeight: 400,
      lineHeight: 1.65,
    }
rounded: { ui: 8px }
spacing:
  { unit: 0.25rem, gap-1: 0.5rem, gap-2: 1rem, gap-3: 1.5rem, gap-4: 2rem }
components:
  button-primary:
    {
      backgroundColor: '{colors.primary}',
      textColor: '{colors.primary-content}',
      rounded: '{rounded.ui}',
    }
  button-ghost:
    {
      backgroundColor: '{colors.base-100}',
      textColor: '{colors.base-content}',
      rounded: '{rounded.ui}',
    }
  category-selected:
    {
      backgroundColor: '{colors.accent}',
      textColor: '{colors.accent-content}',
      rounded: '{rounded.ui}',
    }
  prompt-card:
    {
      backgroundColor: '{colors.base-100}',
      textColor: '{colors.base-content}',
      rounded: '{rounded.ui}',
      padding: 1rem,
    }
  prompt-card-wide:
    {
      backgroundColor: '{colors.base-100}',
      textColor: '{colors.base-content}',
      rounded: '{rounded.ui}',
      padding: 1.25rem,
    }
  prompt-example:
    { rounded: '{rounded.ui}', backgroundColor: '{colors.base-100}' }
  prompt-preview:
    {
      backgroundColor: '{colors.base-200}',
      textColor: '{colors.base-content}',
      rounded: '{rounded.ui}',
      padding: 1rem,
    }
  text-entry:
    {
      backgroundColor: '{colors.base-100}',
      textColor: '{colors.base-content}',
      rounded: '{rounded.ui}',
    }
---

# Prompt Library

The current Prompt Library is the sole visual reference. Keep its blue stacked sheets and self-hosted Inter. Put the reader’s task first, from the search field to the prepared text.

## Palette

| Role                                   | Light             | Dark              |
| -------------------------------------- | ----------------- | ----------------- |
| Primary action, links and focus        | #2654D3           | #9EB8FF           |
| Ink on primary                         | #FFFFFF           | #111C38           |
| Accent surface, selected or unresolved | #E9EFFF           | #262F47           |
| Ink on accent                          | #274FC0           | #A1BCFF           |
| Page / secondary surface               | #FFFFFF / #F4F5F7 | #17181B / #202125 |
| Main / supporting text                 | #1C2030 / #565D6A | #F0F1F4 / #B0B3BE |
| Divider / editable field outline       | #DCE0E7 / #858C99 | #383B42 / #767E8F |
| Error text and border                  | #884900           | #FFCA87           |

Use semantic CSS tokens for every surface and state. Use a flat accent surface for selection, a neutral outline for cards and text alongside errors. The logo and exported share image use the light palette. Use one daisyUI theme controller with a sun and moon swap. Follow the system appearance until the reader picks light or dark. Remember that choice across visits.

Use the supporting text color for input placeholders. Fill buttons with a flat semantic color.

The desktop catalogue reuses the original tinted banner and its blue paper illustration. The four illustration colors above follow the active appearance. The dot field and small sheet shadows belong to the print illustration alone.

## External links

Open external web links with `target="_blank"` and `rel="nofollow noopener noreferrer"` through the shared external link component. Announce the new tab and preserve the supplied URL.

## Type and geometry

Use the primary color for recommended skill names in the Markdown preview.

Give skill recommendations up to three columns. Keep every skill name visible in reading order. Align icon-only daisyUI extra-small buttons for the source and installation command on the trailing edge. Preserve a 44 px hit area at standard text size. Confirm a successful command copy with a toast. If clipboard access fails, show the selectable command beside the affected skill. Put models in their own group below the recommendations.

Inter Variable serves the interface. Use regular 400 for prose, 500 for labels and controls, 600 for names in guidance, and 650 for headings. At a 16 px root, captions are 13 px, supporting text and Markdown source 14 px, body and inputs 16 px, card titles 18 px, and section headings 20 px. Page titles use 40 px on desktop, 32 px through 52rem and 28 px through 35rem. Body line height is 1.55, preview line height 1.65. Allow long words and labels to wrap. Keep the preview within 72 characters per line and preserve its whitespace. Disable ligatures in the preview and its text editor so literal characters stay easy to distinguish.

Use one 8 px radius for rounded elements. Space on a 4 px grid, with 8 px within a control, 16 px inside a card and 24–32 px between groups. Give actions 44 px of height where space allows. Use a filled primary button for the main action and a quiet secondary button for alternatives. Navigation uses text links. Align pages, header and footer to the same responsive gutters. On phones, use 16 px gutters, a 28 px mark and a 16 px wordmark. Let the appearance control move to a new row and long select values wrap when text is enlarged.

Lucide controls use 18 px boxes and a 1.7 stroke. Use 16 px icons for category labels and navigation within content. Pair commands with visible text. Give icon-only controls an accessible name and a 44 px target. Keep the stacked-sheets mark for the brand, the browser icon and the 1200 × 630 share image. The share image uses the compact home heading and instruction. Use the intrinsic mark without a second background on transparent icons, and a solid blue background for the iOS icon.

Keep links within prose underlined. Use color, border or surface changes for hovering over navigation, cards and controls. Show a 2 px outline with a 3 px offset on keyboard focus. Show a pressed border in forced colors. Use a muted surface for unavailable controls. Border feedback takes 130 ms ease-out. The example chevron turns in 150 ms without delaying the content. The theme icons use the daisyUI swap transition. With reduced motion, these state changes are immediate. Selects keep their native arrow.

Group related inputs with daisyUI fieldsets and a meaningful legend. Display prompt text inside one `pre` and `code` in a daisyUI `mockup-code` surface. On prompt pages, label the source “Markdown” with a file icon in a slim header. Set the source in system monospace. Use the primary color for headings and list or quote markers, and the supporting text color for code fences. Keep the label outside the selectable text. Use prose typography for the workshop preview. The copy action briefly shows a check and “Prompt copié” in place. Keep pending and blocked copy messages by the action. Use a daisyUI toast for confirmations that involve a separate control, such as resetting fields and starting a download. On narrow screens, place it at the top to leave the download action in view. Keep errors near the relevant input.

## Reading order

- **Desktop catalogue (64rem and up).** Use the original “Catalogue de prompts” banner, a 44 px Inter heading, the illustrated stack of sheets and the workshop link. Align the category rail with search and results to its right. Give cards a 20 px inset, a heart button beside the title, and a category label with an icon at the bottom.
- **Narrow catalogue.** Keep “Trouver un prompt”, the search box, the category select and compact cards with the category in text. Place the workshop link beside the results heading when space permits.
- **Discovery.** Show categories with a published prompt in the category rail and select. The workshop lists all authoring categories. An obsolete category falls back to all categories and retains the search. Show favorites and the last copied prompt on the unfiltered catalogue as rectangular links with the category icon and prompt title. Use real counts. Give result cards equal height, space for a two-line title, and a three-line description. Let titles wrap further when space is limited and keep their full text available. The card surface opens the prompt with its complete description. The heart toggles the favorite with a separate 44 px target and fills when selected.
- **Prompt.** Show the category and the same heart with the “Favori” label below the description. Place any useful skills and model recommendations before the example and fields. Use headings and short text rows. At narrow widths, stack skills above models in reading order and place links to the fields and preview directly below the title. Keep fields before the preview. A prompt without fields uses one preview column. On wide screens, give the preview text a keyboard-focusable scroll area up to 28rem or 55% of the viewport height. Put copy, edit and their feedback at the top of the preview. Keep the raw text link and the GitHub suggestion link, when configured, below it. A blocked clipboard leaves a manual selection action available.
- **Workshop and site information.** Let authors turn a passage into a field, try the form and download the blank model. Give the trial preview a keyboard-focusable scroll area up to 20rem or 45% of the viewport height. Place errors next to the input that needs attention and move focus to it. Offer an immediate undo when editing the source releases an associated passage. Use a single reading column with a 56ch measure for legal pages and a working catalogue link on the 404. The same footer exposes privacy, legal notices, contact and the public catalogue.

## French copy

Use sentence case, “vous” in instructions and an infinitive on commands. Prefer one short sentence per idea. Name the task and its result. Keep prerequisites with the prompt. Use full stops for pauses. Avoid “boostez”, “révolutionnez”, “libérez votre potentiel”, “tout-en-un” and “transformez votre business”. Keep published examples identifiable as possible results.
