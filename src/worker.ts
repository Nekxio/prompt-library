import { servePromptMcp, type StaticAssets } from './lib/mcp.ts';

type WorkerEnv = { ASSETS: StaticAssets };

const fetchSite = async (
  request: Request,
  env: WorkerEnv,
): Promise<Response> => {
  const path = new URL(request.url).pathname;
  if (path === '/mcp') return servePromptMcp(request, env.ASSETS);
  return env.ASSETS.fetch(request);
};

export default { fetch: fetchSite };
