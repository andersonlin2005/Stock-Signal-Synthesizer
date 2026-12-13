import type { IncomingMessage, ServerResponse } from 'node:http';

export interface ServerKeys {
  geminiApiKey?: string;
  finnhubApiKey?: string;
}

export declare function handleApiRequest(
  req: IncomingMessage,
  res: ServerResponse,
  serverKeys?: ServerKeys,
  overridePathname?: string
): Promise<boolean>;

export declare function sendJson(
  res: ServerResponse,
  status: number,
  body: unknown,
  extraHeaders?: Record<string, string>
): void;
