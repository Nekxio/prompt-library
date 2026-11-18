import type { APIRoute } from 'astro';
import { getPrompts } from '../../lib/catalog';
import {
  profileFor,
  renderObject,
} from '../../../design/studio-lab/materials.ts';

export const getStaticPaths = async () =>
  [...new Set([...(await getPrompts()).map(({ id }) => id), 'atelier'])].map(
    (id) => ({ params: { id } }),
  );

export const GET: APIRoute = async ({ params }) =>
  new Response(await renderObject(profileFor(params.id!)), {
    headers: { 'Content-Type': 'image/webp' },
  });
