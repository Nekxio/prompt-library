import type { APIRoute } from 'astro';
import { getPrompts } from '../lib/catalog';
import { agents, categories } from '../lib/taxonomy';

export const GET: APIRoute = async () => {
  const prompts = (await getPrompts()).map(
    ({
      id,
      slug,
      title,
      description,
      category,
      agents,
      fields,
      url,
      rawUrl,
      skills,
      recommendedModels,
    }) => ({
      id,
      slug,
      title,
      description,
      category,
      agents,
      fields,
      url,
      rawUrl,
      skills,
      recommendedModels,
    }),
  );
  return Response.json(
    { categories, agents, prompts },
    {
      headers: { 'X-Robots-Tag': 'noindex' },
    },
  );
};
