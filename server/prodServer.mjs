import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { handleApiRequest, sendJson } from './apiHandlers.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DIST_DIR = path.resolve(__dirname, '..', 'dist');
const PORT = Number(process.env.PORT || 8080);
const HOST = '0.0.0.0';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.woff2': 'font/woff2',
};

function applySecurityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
}

function serveFile(res, filePath, isHashedAsset) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  res.statusCode = 200;
  res.setHeader('Content-Type', contentType);
  res.setHeader(
    'Cache-Control',
    isHashedAsset
      ? 'public, max-age=31536000, immutable'
      : ext === '.html'
        ? 'no-cache'
        : 'public, max-age=3600'
  );
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer(async (req, res) => {
  applySecurityHeaders(res);

  if (!req.url) {
    sendJson(res, 400, { error: 'Bad Request' });
    return;
  }

  const urlObj = new URL(req.url, `http://localhost:${PORT}`);
  const pathname = urlObj.pathname;

  // Cloud Run startup / liveness health probe
  if (pathname === '/healthz') {
    sendJson(res, 200, { status: 'ok', service: 'stock-signal-synthesizer' });
    return;
  }

  // API proxy endpoints (reads API keys safely from Cloud Run environment variables)
  if (pathname.startsWith('/api/')) {
    await handleApiRequest(req, res, {
      geminiApiKey: process.env.GEMINI_API_KEY || '',
      finnhubApiKey: process.env.FINNHUB_API_KEY || '',
    });
    return;
  }

  // Static files from Vite production build (dist/)
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    sendJson(res, 405, { error: 'Method Not Allowed' });
    return;
  }

  const normalizedRel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const candidatePath = path.resolve(DIST_DIR, normalizedRel);

  // Prevent path traversal outside DIST_DIR
  if (!candidatePath.startsWith(DIST_DIR)) {
    sendJson(res, 403, { error: 'Forbidden' });
    return;
  }

  if (fs.existsSync(candidatePath) && fs.statSync(candidatePath).isFile()) {
    const isHashedAsset = pathname.startsWith('/assets/');
    serveFile(res, candidatePath, isHashedAsset);
    return;
  }

  // SPA fallback to dist/index.html
  const indexPath = path.join(DIST_DIR, 'index.html');
  if (fs.existsSync(indexPath)) {
    serveFile(res, indexPath, false);
    return;
  }

  sendJson(res, 503, {
    error: 'Frontend build not found. Please run `npm run build` first.',
  });
});

server.listen(PORT, HOST, () => {
  console.log(
    `[Stock Signal Synthesizer] Production server listening on http://${HOST}:${PORT}`
  );
  console.log(
    `[Config] GEMINI_API_KEY=${process.env.GEMINI_API_KEY ? 'configured' : 'unset'} | FINNHUB_API_KEY=${process.env.FINNHUB_API_KEY ? 'configured' : 'unset'}`
  );
});

const shutdown = (signal) => {
  console.log(`[Server] Received ${signal}, shutting down gracefully...`);
  server.close(() => {
    process.exit(0);
  });
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
