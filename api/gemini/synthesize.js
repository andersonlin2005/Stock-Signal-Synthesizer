import { handleApiRequest } from '../../server/apiHandlers.mjs';

export default async function handler(req, res) {
  await handleApiRequest(
    req,
    res,
    {
      geminiApiKey: process.env.GEMINI_API_KEY || '',
      finnhubApiKey: process.env.FINNHUB_API_KEY || '',
    },
    '/api/gemini/synthesize'
  );
}
