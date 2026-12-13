import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import { loadEnv } from 'vite';
import { handleApiRequest } from './apiHandlers.mjs';

export function stockSignalApiPlugin(): Plugin {
  return {
    name: 'stock-signal-api-proxy',
    configureServer(server) {
      const env = loadEnv(server.config.mode, process.cwd(), '');

      server.middlewares.use(
        async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
          const handled = await handleApiRequest(req, res, {
            geminiApiKey: env.GEMINI_API_KEY || '',
            finnhubApiKey: env.FINNHUB_API_KEY || '',
          });
          if (!handled) {
            next();
          }
        }
      );
    },
  };
}
