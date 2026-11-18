# Prompt Library

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Astro builds static pages from local Markdown. TypeScript supplies browser interactions. Tailwind CSS and daisyUI supply interface primitives. The project uses pnpm. Cloudflare Workers Static Assets serves the site and a Worker exposes the published catalogue over MCP.

## Users

People who already use AI tools come with a task to complete. They need to identify a suitable prompt, see what information it requires and bring the prepared text back to their own tool. A second workflow serves the person turning a working instruction into a reusable model. The repository owner maintains and publishes the catalogue.

The published collection currently emphasizes software development and also contains a research task. This content supports designing for developers with an existing workflow. Readers’ occupations, visit frequency and preferred devices are unmeasured.

## Product purpose

Make an authored instruction useful at the moment of need. A reader can inspect the complete template and copy it either ready to run or with explicit places to complete later. The interface uses French sentence case and addresses readers as « vous ». A template retains its authored language and literal content.

## Discovery and preparation

- **Find a prompt.** Each entry has one primary category, an immutable identifier, a stable page URL and a stable plain-text URL. The index shows the first authored paragraph and the number of fields. Categories with published prompts are available for filtering. Every search word must match. Title matches carry the most weight, followed by authored aliases, description and body. Search and category filters intersect. Search terms stay in the tab. A category can be shared in the URL. Returning from a prompt restores the catalogue context.
- **Return to saved work.** « Mes favoris » groups saved entries under « Favoris enregistrés » together with the last successfully copied prompt and remains available while filtering. The saved shortcuts use public prompt IDs. An answer or a prepared prompt belongs to the current tab.
- **Prepare the text.** The prompt page starts with its purpose. Further authored paragraphs are available under « Conseils d’utilisation ». When present, the tools disclosure contains skill guidance and model recommendations. It opens by default on wide screens. An authored example is available before the fields. Examples distinguish the fictitious input from a possible result. A prompt that invokes a skill can keep installation instructions separate from the command to copy.
- **Use the fields.** Each variable has one definition in authored order. Repeated occurrences use the same answer. Required values left empty display the field label above `[À compléter]`. Optional arguments add their separator only when filled. A choice can carry a human-readable description alongside its literal value. A checked option inserts the authored text. Repeatable sources keep their visible order. Answers update the preview literally and belong to this tab’s session.
- **Copy or retouch.** The initial HTML contains the default preview. A copy succeeds after clipboard confirmation. If the clipboard is unavailable, the reader can select the complete text manually. A free edit starts from the prepared text. Cancelling restores the fields, and reloading clears the free edit. A storage failure leaves the current text usable.

## Authoring and publication

In the browser workshop, authors paste an instruction, or start with an editable example that selects a passage. They name that passage or reuse an existing field. Each association links the exact passage to its field and can restore the text selection. Authors can try answers against the preview and undo an edit that released a passage. The download contains the blank Markdown model and its metadata. Trial answers stay in the tab.

The owner maintains the files in `src/content/prompts/`. A checked build publishes the page, plain text and JSON together. The catalogue is public by URL and carries `noindex` directives. Markdown and the JSON catalogue include agent compatibility metadata. A configured GitHub Issues link lets readers suggest a change with the prompt title and public URL.

The public MCP endpoint lets Codex and Claude Code list prompts or read an unfilled template with its fields and guidance. Requests are stateless and use the same published files as other readers.

## Accessibility

Target WCAG 2.2 AA. Preserve reading order when content reflows, visible keyboard focus, actionable errors, selectable previews and reduced-motion behavior. Follow the system’s light or dark appearance until the reader chooses one. Keep the catalogue and default preview readable when browser scripting is unavailable.

## Volume home

The root opens Volume compact. Readers can find, save and compose a prompt there. The browser history keeps the selected catalogue or favorites view and category. A retouch stays with its prompt while the Volume page is open. The static HTML links every published prompt when JavaScript is unavailable. Detailed preparation pages retain session drafts, authored guidance and downloads. The inline workshop hands its source and linked passages to the Markdown export at `/atelier/`. These persist across reloads in the tab's session storage. Trial answers and export metadata stay in page memory. The public JSON, text and MCP addresses remain stable.
