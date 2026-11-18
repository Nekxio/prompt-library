# Prompt Library

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Astro static pages, TypeScript, pnpm and daisyUI. Cloudflare Workers Static Assets serves the site. The Worker provides access to the published catalogue over MCP.

## Purpose

People who already use AI come to the catalogue with a specific task. They find a prompt, adapt it and copy the prepared text into their tool. Search opens on the home page. French is the interface language. Templates keep their authored language.

## Discovery and preparation

Each template has one primary category, an immutable identifier and a stable page and text URL. All search words must match. Title matches carry the most weight, followed by authored aliases, description and body. The category filter intersects with the search. Search terms stay in the current tab. The category is shareable in the URL. A browser return restores catalogue context. Favorites and the last successful copy appear on the home page. Only prompt IDs persist in this browser.

The preparation page shows authored skill guidance and recommended GPT or Claude models with their effort levels above the fields. The page exposes the default preview in the initial HTML. Fields appear once per variable, in order. Empty text and choice fields render their field label above `[À compléter]` and can be copied for completion elsewhere. Optional checkboxes insert authored text when checked and omit it otherwise. Values update the preview literally and stay private to the current tab session. Copy succeeds only after clipboard confirmation. Readers can select the completed text manually. A free edit starts with the prepared text and disappears when cancelled or reloaded. Each authored example can show a fictitious input and possible result before the fields.

## Publishing and access

The owner maintains Markdown files locally. The browser workshop turns selected passages from a working instruction into reusable fields and downloads the blank Markdown model. A configured GitHub Issues link lets readers suggest a change using the prompt title and public URL. A checked build publishes HTML, plain text and a JSON catalogue together. Content is public by URL and carries noindex directives. Markdown and the JSON catalogue include agent compatibility metadata for consumers of those formats.

The public MCP endpoint lets Codex and Claude Code list prompts or read an unfilled template with its fields and guidance. Requests are stateless and the tools use the same published files as other readers.

## Accessibility

Target WCAG 2.2 AA. Preserve single-column reading order on narrow screens, keyboard focus, actionable errors, a selectable preview, and light and dark appearances with a system default.
