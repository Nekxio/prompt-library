import { glob, readFile } from 'node:fs/promises';
import { basename, isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Loader } from 'astro/loaders';
import { parseFrontmatter } from 'astro/markdown';

export const readPromptSource = (source: string) => {
  const header = /^\uFEFF?---[ \t]*\r?\n[\s\S]*?\r?\n---[ \t]*(?:\r?\n|$)/.exec(
    source,
  );
  if (!header)
    throw new Error(
      'Use YAML frontmatter enclosed by two lines of three hyphens.',
    );
  return {
    metadata: parseFrontmatter(header[0]).frontmatter,
    body: source.slice(header[0].length),
  };
};

const isPromptFile = (id: string) =>
  id.endsWith('.md') && basename(id) !== 'README.md';

// Using Astro's Markdown renderer would import image examples as real site assets.
export const promptLoader: Loader = {
  name: 'prompt-sources',
  load: async ({ config, store, parseData, watcher, logger }) => {
    const root = fileURLToPath(config.root);
    const directory = resolve(root, 'src/content/prompts');
    const loadFile = async (id: string) => {
      const path = resolve(directory, id);
      const filePath = relative(root, path);
      try {
        const { metadata, body } = readPromptSource(
          await readFile(path, 'utf8'),
        );
        const data = await parseData({ id, data: metadata, filePath });
        store.set({ id, data, body, filePath });
      } catch (cause) {
        throw new Error(
          `${filePath}: ${cause instanceof Error ? cause.message : String(cause)}`,
          { cause },
        );
      }
    };

    store.clear();
    for await (const id of glob('**/*.md', { cwd: directory })) {
      if (isPromptFile(id)) await loadFile(id);
    }
    if (!watcher) return;

    watcher.add(directory);
    watcher.on('all', (event, path) => {
      const id = relative(directory, path);
      if (!isPromptFile(id) || id.startsWith(`..${sep}`) || isAbsolute(id))
        return;
      if (event === 'unlink') store.delete(id);
      if (event === 'add' || event === 'change') {
        loadFile(id).catch((error: Error) => logger.error(error.message));
      }
    });
  },
};
