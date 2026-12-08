# syntax=docker/dockerfile:1

# ---- stage 1: production dependencies only ----
FROM node:26-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
# npm ci installs exactly what the lockfile says and fails if it does not match package.json
RUN npm ci --omit=dev

# ---- stage 2: the runtime image ----
FROM node:26-slim
ENV NODE_ENV=production
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY src ./src
# seedAdmin.js and seedDemo.js, run with: docker compose exec api npm run seed:admin
COPY scripts ./scripts

# the base image ships an unprivileged "node" user, the API never needs root
USER node

# no secrets are baked in: JWT_SECRET, TOTP_ENCRYPTION_KEY, MONGODB_URI and the rest arrive as environment variables at runtime
EXPOSE 3000

HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=5 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "src/server.js"]
