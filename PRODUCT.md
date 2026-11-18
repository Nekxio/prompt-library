# Prompt Library

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Astro static pages, TypeScript, pnpm and daisyUI. Cloudflare Workers Static Assets is the intended host. The same static build serves every reader.

## Purpose

The owner opens the library on a work computer, finds a reusable prompt, fills its fields and copies the result into an AI tool. The catalogue opens immediately. French is the interface language. Templates keep their authored language.

## Discovery and preparation

Each template has one primary category, compatible agent labels, an immutable identifier and a stable page and text URL. Search covers title, description and body. Category and agent filters intersect with the search. A browser return restores catalogue context.

The preparation page exposes the template in the initial HTML. Fields appear once per variable, in order. Every field is required. Values update the preview literally and stay private to the current tab session. Copy succeeds only after validation and clipboard confirmation. Readers can select the completed text manually.

## Publishing and access

The owner maintains Markdown files locally. A checked build publishes HTML, plain text and a JSON catalogue together. Content is public by URL and carries noindex directives. Agent labels describe intended compatibility. They do not execute or rewrite templates.

## Accessibility

Target WCAG 2.2 AA. Preserve single-column reading order on narrow screens, keyboard focus, actionable errors, a selectable preview, and light and dark appearances with a system default.
