# Working on Prompt Library

This standalone repository builds a public static catalogue from local Markdown. Read `PRODUCT.md` for product decisions, `DESIGN.md` for the interface, and `README.md` for setup, content authoring and release instructions.

## Implementation

- Use the pinned pnpm toolchain and official project CLIs for dependency or tooling changes. Add official Astro integrations with `pnpm astro add <integration>` and other dependencies with `pnpm add`. Keep the lockfile in the same commit as a manifest change.
- Check framework API usage with the `astro-docs` MCP server, especially for content collections and newer features. Use the [official Astro documentation](https://docs.astro.build/) when the server is unavailable, and check compatibility with the installed Astro version.
- Write application logic, identifiers, comments and technical documentation in English. Use French sentence case and “vous” for interface instructions. Templates may address an AI tool in their authored language.
- Write TypeScript with named `const` arrow functions. Keep page composition in Astro, browser events in `src/scripts`, and business rules in `src/lib`. Prefer a direct function, an existing semantic component or a native control when it solves the problem.
- Keep template syntax, validation and literal substitution in `template.ts`. The catalogue builder provides both the HTML pages and the machine-readable routes. Use the same field definitions for forms, drafts and previews. Add an abstraction when two callers share a rule.
- Keep one concern per change. Remove unused code introduced by a change. Give every added dependency a concrete purpose.
- For daisyUI changes, read the project skill in `.agents/skills/daisyui/SKILL.md` and the linked guide for the component. Use the [Tailwind CSS documentation](https://tailwindcss.com/docs/) for compiler and utility conventions. The Skills CLI records the upstream revision in `skills-lock.json`.

## Content and privacy

- Follow the [prompt authoring guide](src/content/prompts/README.md) when framing or writing a catalogue prompt.
- Edit content in `src/content/prompts/`. Keep published IDs and slugs stable. Use the category and agent identifiers in `src/lib/taxonomy.ts`.
- Preserve the exact template body, including whitespace, code fences and literal delimiters. The content directory is excluded from automatic formatting for this reason.
- Prompt answers belong to the current tab. Keep them out of URLs, generated files, analytics and logs. Render input as text. A blocked storage or clipboard API must leave the current text usable.
- Never inspect `.env` files or credentials. The local build and test suite run without cloud credentials.

## Verification

Start a new behavior with a failing test. Cover compiler and validation rules in `tests/`, and observable browser flows in `e2e/`. For a focused change, run the affected checks. Before a release, run the full sequence in `README.md` against the production build.

For local dev checks on macOS or Linux, start Astro in background mode with `pnpm dev --background`. Poll `/_astro/status` on the reported dev URL for readiness. Stop a background server you started with `pnpm astro dev stop`.

Check interface changes in the light and dark appearances, at 320 CSS pixels and with enlarged text. Walk the changed path using the keyboard. Keep focus visible and report the browser, assistive technology and hardware actually used. Update `DESIGN.md` when a reusable visual pattern changes.

## Version control and publication

Use the owner's GitButler workflow. Work on a dedicated `codex/<description>` branch and commit each validated unit with a matching Gitmoji and a single-line English subject. Check the `but` skill for commands. If `but status` fails because the repository is unmanaged, use Git. Ask before enabling GitButler workspace mode, deleting data or changing another session's work.

Push, open a pull request or deploy only on the owner's explicit instruction. Wrangler preview runs locally with `--local`.
