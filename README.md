# Prompt Library

A personal catalogue of reusable prompts. Astro publishes each template as a French preparation page and a plain-text file.

## Local development

Use the Node version in `.node-version` and the pnpm version in `package.json`.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

The root serves Volume compact in development and in the Worker build. Its catalogue, composition studio and interactive workshop share one entry point. Detailed prompt pages, the full Markdown workshop at `/atelier/`, and the advanced catalogue at `/catalogue/` remain available. The following instructions describe the detailed catalogue.

Open `/catalogue/` on the local URL printed by Astro. Use ⌘K on macOS or Ctrl+K to focus search. Search with separate words or an authored synonym, then narrow the results by category. Your search words stay in the tab. The URL can share the selected category. Old links with `q` open the catalogue without applying those words. Each catalogue entry shows its outcome and field count. Open an entry to fill its fields or edit this copy. Use the bookmark to save an entry and open “Mes favoris” to find your favorites and the last prompt you copied. Reloading a prompt restores compatible field answers in the same tab.

## Checks

```sh
pnpm format:check
pnpm check
pnpm test
pnpm build
PLAYWRIGHT_SKIP_BROWSER_GC=1 pnpm exec playwright install chromium
pnpm test:e2e
```

`pnpm preview:worker` serves the production build locally with the Workers Static Assets routing and headers. The browser suite builds a separate catalogue under `.wrangler/e2e-dist` and serves it on port 4387. Test-only prompts cover choices, authored examples and templates without fields. The browser installation command keeps other cached Playwright versions.

## Author a prompt

Use the [prompt authoring guide](src/content/prompts/README.md) to define the scope, required inputs, and execution workflow.

Add a UTF-8 Markdown file to `src/content/prompts/`. Choose a new immutable `id` for draft storage and a permanent `slug` for the public URL. Both start with a lowercase ASCII letter and allow lowercase letters, digits, and single hyphens between segments. Keep them when renaming the file or editing the title. The first description paragraph is the catalogue summary. Use a YAML literal block (`|-`) and a blank line to add setup details on the prompt page.

```markdown
---
id: p-010
slug: adapter-une-consigne
title: Adapter une consigne
description: Reformuler une consigne pour un groupe en conservant son objectif.
category: enseignement
agents: [claude, copilot]
fields:
  niveau:
    label: Niveau du groupe
    choices: [Collège, Lycée]
  consigne:
    label: Consigne de départ
    help: Collez le texte exact distribué en classe.
---

Reformule cette consigne pour un groupe de niveau {{niveau}}.

{{consigne}}
```

Choose one category and at least one distinct agent from `src/lib/taxonomy.ts`. The workshop fills the `agents` metadata with all supported IDs when exporting Markdown. Keep the description short enough to help a reader choose a prompt. The build rejects unknown metadata keys, unknown categories or agents, duplicate IDs or slugs, malformed placeholders, metadata for absent fields, and empty or duplicate choices.

The optional `aliases` list supplies phrases readers might search for. An optional `example` has two required plain-text strings, `input` and `output`. Use a fictitious input and a representative answer. Examples and aliases can change while existing field drafts stay compatible.

### Recommend a skill or a model

Set `skills` to a list with a `name` and a short reader-facing `when` for each skill. Add `url` when you can point readers to a public HTTPS page.

Prefer the skill’s individual page on skills.sh. A GitHub repository, skill directory or `SKILL.md` link also supplies a copyable installation command when `name` matches the installed skill name. Other HTTPS URLs appear as documentation links.

For a skill with its own installer, set `installation.command` to the official one-line terminal command and list the setup steps in `installation.steps`. The explicit command takes precedence and stays visible for manual copying.

The prepared text on the prompt page asks the agent to use each applicable skill and gives fallback instructions when a skill is unavailable.

For a template that readers paste as a command, set `includeInPrompt` to `false` on each listed skill. The page still shows the links and copies the command starting at its first character.

```yaml
skills:
  - name: grilling
    when: Pour trancher une décision de périmètre qui change le plan
    url: https://skills.sh/mattpocock/skills/grilling
```

Under `recommendedModels`, use `gpt`, `claude` or both. Each entry needs a `model` name and an `effort` label as shown in the corresponding tool. Add a recommendation after trying the prompt with that setting. Omit sections for which you have no recommendation. The prompt page displays the supplied guidance above the fields.

### Start from a working instruction

Open `/atelier/`, paste an instruction or load the example, select each variable passage and name its field. The passage list links each field to its original selection. Reuse an existing field for repeated passages. Try the generated form, review the fixed text for personal details and download the blank Markdown model. Copy it to `src/content/prompts/` and run the authoring checks. The YAML serializer quotes field labels and metadata as needed. Trial answers stay in page memory. Your browser may restore them when you go back.

### Write the template

Everything after the closing frontmatter line is the template, including blank lines, indentation, Markdown fences, and the final newline. A token such as `{{lesson_topic}}` creates one text field. Names follow `[a-z][a-z0-9]*(?:_[a-z0-9]+)*`. Spaces, accents, uppercase letters, and doubled underscores are invalid. First occurrence sets field order, and later occurrences reuse the same input.

Use `\{{lesson_topic\}}` to show literal `{{lesson_topic}}` in the completed text. Escape each double delimiter, including inside code blocks. Two backslashes immediately before a delimiter produce a single backslash and leave the delimiter active. Backslashes elsewhere are preserved. Values are inserted exactly once as plain text.

Omit `fields` to use generated labels and multiline entry. Use `label` and `help` to guide the reader. Empty text and choice fields display their label followed by `[À compléter]`. Readers can copy an incomplete prompt and finish it elsewhere. Provide French labels for these completion markers.

Use a `choiceLabels` mapping from literal values to display labels when readers need a description for each option. The published field still lists the permitted values in `choices`. Set `optionalPrefix` on a text or choice field to omit it when blank. A supplied answer gets the exact prefix before its value. For an optional command argument, use a single space as the prefix. Changing a display label preserves existing drafts. Changing the prefix expires them.

Set `emptyChoiceLabel` on an optional select when the template defines a default behavior. For example, use “Globale” if a review prompt covers both functional and technical concerns by default.

For a prompt that accepts sources, declare a repeatable text field and place `{{sources}}` after the request. Each entry can contain a path, link or multiline excerpt. The prepared text includes the prefix once and a blank line between nonblank entries. The tab’s draft keeps all entries in their original order, including empty rows.

```yaml
fields:
  sources:
    label: Sources (facultatif)
    repeatable: true
    optionalPrefix: "\n\n### Sources\n\n"
```

For a template that starts with a client-specific invocation, set `commandTabs: true` on its first placeholder and provide at least two choices. The preview opens with the first invocation selected. Switching tabs keeps all command arguments, and a saved client choice reopens its tab.

Set `checkedText` on a field to create an optional checkbox. This field adds an instruction to cite sources.

```yaml
fields:
  include_sources:
    label: Inclure les sources
    checkedText: |-


      ## Sources

      Cite les sources utilisées.
```

The matching `{{include_sources}}` placeholder inserts the entire YAML string verbatim when checked and an empty string when unchecked. Put any separating whitespace inside `checkedText`. The checkbox starts unchecked. `checkedText` must contain nonblank text and cannot be combined with `choices`. The loader reserves `README.md` files for documentation.

### Read the catalogue from another tool

Fetch `/catalog.json` for ordered prompts, category and agent definitions, field names, choices or `checkedText`, and root-relative `url` and `rawUrl` links. Fetch `rawUrl` to read the exact unfilled body as UTF-8 plain text. The dedicated HTML page is at `/prompts/{slug}/` and the source text is at `/prompts/{slug}/prompt.txt`.

Each JSON entry includes `skills` and `recommendedModels` when the author supplies them. Draft compatibility covers the exact template body, permitted choice values, repeatable fields, optional prefixes, and literal checkbox text. Title, label, help, choice-order and recommendation edits preserve compatible drafts.

## Project map

| Location                                             | Responsibility                                                                  |
| ---------------------------------------------------- | ------------------------------------------------------------------------------- |
| `src/content/prompts/`, `src/lib/prompt-metadata.ts` | Authored templates and their shared frontmatter schema                          |
| `src/lib/prompt-source.ts`, `src/lib/catalog.ts`     | Read Markdown as data, validate entries, and build the public catalogue         |
| `src/lib/template.ts`, `src/lib/preparation.ts`      | Parse fields, render exact output, handle tab drafts and validate copy attempts |
| `src/lib/discovery.ts`                               | Rank search results and combine catalogue URL filters                           |
| `src/pages/`, `src/components/`, `src/layouts/`      | Generate pages, raw text and JSON with shared Astro components                  |
| `src/scripts/`, `src/styles/`                        | Enhance the static pages with TypeScript and daisyUI                            |
| `tests/`, `e2e/`                                     | Node behavior tests and Playwright browser checks                               |

`PRODUCT.md` records the product contract. `DESIGN.md` defines the interface. `AGENTS.md` sets repository conventions.

## Tooling

Astro compiles the static site. Tailwind CSS and its Vite plugin compile daisyUI controls. Fontsource serves Inter and Newsreader locally, and Lucide supplies the icons. TypeScript, the Node types and Astro Check verify the code and templates. Prettier and its Astro plugin format source files. Playwright drives Chromium, axe checks accessibility in the rendered pages, and Wrangler simulates static routing and headers locally. Unit tests use Node’s built-in runner.

After changing the mark, home copy or type, run `pnpm build`, then `node scripts/export-brand.ts` and rebuild to include the refreshed images. The script uses the installed Chromium to export the share image, touch icon and favicon frames from the current interface.

## GitHub suggestions

Every prompt page offers a link to a draft issue in `Nekxio/prompt-library` containing the model title and its URL on the site configured in `astro.config.mjs`. The reader signs in and submits it on GitHub.

To test a different destination, set `PUBLIC_GITHUB_REPOSITORY_URL` to a repository with Issues enabled and `PUBLIC_SITE_URL` to the HTTPS origin to include in the draft before `pnpm build`.

## Connect Codex or Claude Code

Once the Worker is published, add the public MCP server to the client you use.

```sh
codex mcp add prompt-library --url https://prompts.leohilaire.com/mcp
claude mcp add --transport http prompt-library https://prompts.leohilaire.com/mcp
```

Open a conversation and ask the assistant to find the prompt for planning an implementation and show which skills it recommends. `list_prompts` lists the published titles and descriptions. `get_prompt` takes the prompt slug and returns its canonical public link, unfilled template, field definitions and any authored guidance. The tools use the published catalogue and require no sign-in to the library.

For a local check, run `pnpm build` and `pnpm preview:worker`, then use `http://127.0.0.1:8787/mcp` in the client configuration.

If the published domains change, update the allowed browser origins in `src/lib/mcp.ts` alongside `wrangler.jsonc`.

## Release

Run all checks above, then use `pnpm preview:worker` to review the build locally. `wrangler.jsonc` serves `dist/` through Workers Static Assets. It contains no account identifiers. The catalogue, prompt pages and machine-readable responses revalidate on each request. Fingerprinted assets can be cached for one year. Unknown paths return HTTP 404.

### Before publication

- Confirm the intended Cloudflare account and Worker name. Check administrator MFA and who can deploy and read logs. Check which zone features can inject scripts. Compare the account's URL logging, exports and retention with the privacy notice. Use aggregate error and usage metrics for alerts.
- Confirm that the custom domains are the public entry points. Wrangler disables the Worker’s `workers.dev` route and version URLs. In Cloudflare, also check for independently configured public branch previews. [Version URLs](https://developers.cloudflare.com/workers/versions-and-deployments/version-urls/)
- With authorized access to the package registry, run `pnpm audit --audit-level high` against the checked dependencies. Resolve applicable high and critical advisories before publishing. [pnpm audit](https://pnpm.io/cli/audit)
- Record the deployed Worker version if one exists and the zone rules. Restore the previous version from **Deployments → Rollback** and restore the zone rules separately if needed. [Cloudflare rollback instructions](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/)

The production origin is `https://prompts.leohilaire.com`. The two Custom Domains in `wrangler.jsonc` provision DNS and certificates for this host and its `www.prompts.leohilaire.com` alias in the active zone. Exclude both hosts from the existing redirect to `https://www.karde.me/leo-hilaire` if its filter covers them. In **Rules → Redirect Rules**, add a Single Redirect matching `(http.host eq "www.prompts.leohilaire.com") or (http.host eq "prompts.leohilaire.com" and not ssl)`. Use a dynamic destination of `concat("https://prompts.leohilaire.com", http.request.uri.path)`, status 301 and **Preserve query string**. Check the certificate on both hosts and test a category URL over HTTP and through the HTTPS alias. [Custom Domains and certificates](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/) · [Single Redirect settings](https://developers.cloudflare.com/rules/url-forwarding/single-redirects/settings/)

### Publish and verify

When the owner requests a release, run `pnpm exec wrangler deploy --env=""` from the checked build to target the production configuration. A deployment publishes the entire catalogue at once.

On the public domain, check the home page, a prompt, its `.txt`, `/catalog.json` and an unknown path. Verify status, media type and cache rules, along with `X-Robots-Tag: noindex`, `X-Content-Type-Options: nosniff`, `Content-Security-Policy: frame-ancestors 'none'` and `Referrer-Policy: same-origin`. Try a raw URL from the intended agent. Connect a client to `/mcp` and call both tools. Search engines may fetch the public files to read the directive. Enter only content suitable for public access.
