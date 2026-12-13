# Stage 1: Build the React + Vite frontend
FROM node:22-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY index.html tsconfig.json tsconfig.app.json tsconfig.node.json vite.config.ts tailwind.config.js postcss.config.js ./
COPY public ./public
COPY src ./src
COPY server ./server

RUN npm run build

# Stage 2: Minimal zero-dependency production runtime for Google Cloud Run
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=8080

# Copy only built static bundle and zero-dependency Node API server
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/server/apiHandlers.mjs ./server/apiHandlers.mjs
COPY --from=builder /app/server/prodServer.mjs ./server/prodServer.mjs

# Run as non-root user for container security
USER node

EXPOSE 8080
CMD ["node", "server/prodServer.mjs"]
