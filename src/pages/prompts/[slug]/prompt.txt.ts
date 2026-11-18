import type { APIRoute, InferGetStaticPropsType } from 'astro';
import { getPrompts } from '../../../lib/catalog';

export const getStaticPaths = async () =>
  (await getPrompts()).map(({ slug, body }) => ({
    params: { slug },
    props: { body },
  }));

type Props = InferGetStaticPropsType<typeof getStaticPaths>;

export const GET: APIRoute<Props> = ({ props }) =>
  new Response(props.body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'X-Robots-Tag': 'noindex',
    },
  });
