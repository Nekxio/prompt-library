import {
  createMcpHandler,
  localhostAllowedHostnames,
  McpServer,
  type CallToolResult,
} from '@modelcontextprotocol/server';
import { z } from 'astro/zod';
import type { Prompt } from './catalog.ts';
import { promptIdentifierSchema } from './prompt-metadata.ts';

export type StaticAssets = { fetch: (request: Request) => Promise<Response> };

const publicSiteOrigin = 'https://prompts.leohilaire.com';
const publicOrigins = [publicSiteOrigin, 'https://www.prompts.leohilaire.com'];
const localHostnames = localhostAllowedHostnames();

type PublishedPrompt = Pick<
  Prompt,
  | 'slug'
  | 'title'
  | 'description'
  | 'url'
  | 'rawUrl'
  | 'fields'
  | 'skills'
  | 'recommendedModels'
>;

const readAsset = async (
  assets: StaticAssets,
  site: string,
  path: string,
  mediaType: string,
): Promise<Response> => {
  // Workers Static Assets rejects redirect mode 'error'.
  const response = await assets.fetch(
    new Request(new URL(path, site), { redirect: 'manual' }),
  );
  const contentType = response.headers.get('content-type')?.split(';')[0];
  if (response.status !== 200 || contentType !== mediaType) {
    throw new Error('Published prompt asset is unavailable.');
  }
  return response;
};

const toolError = (text: string): CallToolResult => ({
  isError: true,
  content: [{ type: 'text', text }],
});

const toolResult = (output: Record<string, unknown>): CallToolResult => ({
  content: [{ type: 'text', text: JSON.stringify(output) }],
  structuredContent: output,
});

const createPromptServer = (assets: StaticAssets, site: string) => {
  const server = new McpServer({ name: 'prompt-library', version: '1.0.0' });
  const annotations = { readOnlyHint: true, openWorldHint: false };

  const withCatalogue = async (
    read: (
      prompts: PublishedPrompt[],
    ) => CallToolResult | Promise<CallToolResult>,
  ): Promise<CallToolResult> => {
    try {
      const response = await readAsset(
        assets,
        site,
        '/catalog.json',
        'application/json',
      );
      const { prompts }: { prompts: PublishedPrompt[] } = await response.json();
      return await read(prompts);
    } catch {
      return toolError('Le catalogue de prompts est indisponible.');
    }
  };

  server.registerTool(
    'list_prompts',
    {
      title: 'Lister les prompts',
      description:
        'Liste les prompts publiés avec leur titre, leur description et leur slug. Utilisez le slug avec get_prompt.',
      inputSchema: z.strictObject({}),
      annotations,
    },
    () =>
      withCatalogue((prompts) =>
        toolResult({
          prompts: prompts.map(({ slug, title, description }) => ({
            slug,
            title,
            description,
          })),
        }),
      ),
  );

  server.registerTool(
    'get_prompt',
    {
      title: 'Récupérer un prompt',
      description:
        'Récupère le texte du modèle publié, ses champs à compléter et ses conseils d’utilisation.',
      inputSchema: z.strictObject({
        slug: promptIdentifierSchema.describe('Slug renvoyé par list_prompts.'),
      }),
      annotations,
    },
    ({ slug }) =>
      withCatalogue(async (prompts) => {
        const prompt = prompts.find((entry) => entry.slug === slug);
        if (!prompt) return toolError('Prompt introuvable.');
        const { title, url, rawUrl, fields, skills, recommendedModels } =
          prompt;
        if (url !== '/prompts/' + slug + '/' || rawUrl !== url + 'prompt.txt') {
          throw new Error('Unexpected published prompt path.');
        }
        const raw = await readAsset(assets, site, rawUrl, 'text/plain');
        const template = new TextDecoder('utf-8', { ignoreBOM: true }).decode(
          await raw.arrayBuffer(),
        );
        return toolResult({
          slug,
          title,
          url: new URL(url, publicSiteOrigin).href,
          template,
          fields,
          ...(skills && { skills }),
          ...(recommendedModels && { recommendedModels }),
        });
      }),
  );

  return server;
};

export const servePromptMcp = async (
  request: Request,
  assets: StaticAssets,
): Promise<Response> => {
  const { origin: site, hostname } = new URL(request.url);
  const origin = request.headers.get('origin');
  const allowedOrigin =
    origin === null ||
    (origin === site &&
      (publicOrigins.includes(origin) || localHostnames.includes(hostname)));
  const response = allowedOrigin
    ? await createMcpHandler(() => createPromptServer(assets, site)).fetch(
        request,
      )
    : new Response(null, { status: 403 });

  const result = new Response(response.body, response);
  result.headers.set('Cache-Control', 'no-store');
  result.headers.set('X-Robots-Tag', 'noindex');
  return result;
};
