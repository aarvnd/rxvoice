# ---- Stage 1: install dependencies and build the React frontend ----
FROM node:20-slim AS build
WORKDIR /app

# Build tools are only a fallback: better-sqlite3 normally downloads a prebuilt binary.
RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json* ./
RUN npm ci --no-audit --no-fund || npm install --no-audit --no-fund

COPY . .
RUN npm run build

# Keep only what the server needs at runtime.
RUN npm prune --omit=dev

# ---- Stage 2: Express serves the API and the built frontend on port 3000 ----
FROM node:20-slim
WORKDIR /app
ENV NODE_ENV=production \
    PORT=3000 \
    DATA_DIR=/app/data

COPY --from=build /app/package.json ./package.json
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/server ./server
COPY --from=build /app/dist ./dist

RUN mkdir -p /app/data
EXPOSE 3000
CMD ["node", "server/index.js"]
