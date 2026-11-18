import { execFileSync } from 'node:child_process';
import { cp, mkdtemp, realpath, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

// Add test-only content without changing the published catalogue.
const root = await realpath(
  await mkdtemp(join(tmpdir(), 'prompt-library-browser-')),
);
for (const name of [
  'src',
  'public',
  'design/studio-lab',
  'astro.config.mjs',
  'package.json',
  'tsconfig.json',
]) {
  await cp(name, join(root, name), { recursive: true });
}
await cp('e2e/fixtures', join(root, 'src/content/prompts'), {
  recursive: true,
});
await symlink(resolve('node_modules'), join(root, 'node_modules'), 'dir');
execFileSync(
  'pnpm',
  [
    'exec',
    'astro',
    'build',
    '--root',
    root,
    '--outDir',
    resolve('.wrangler/e2e-dist'),
  ],
  {
    stdio: 'inherit',
    env: {
      ...process.env,
      PUBLIC_SITE_URL: 'https://library.example',
      PUBLIC_GITHUB_REPOSITORY_URL: 'https://github.com/example/library',
    },
  },
);
