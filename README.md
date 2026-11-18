# Prompt Library

A personal catalogue of reusable prompts. Astro publishes each template as a French preparation page and a plain-text file.

## Local development

Use the Node version in `.node-version` and the pnpm version in `package.json`.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

## Checks

```sh
pnpm format:check
pnpm check
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
```

`pnpm preview:worker` serves the production build locally with the Workers Static Assets routing and headers. The browser suite starts its own local instance on port 4387.
