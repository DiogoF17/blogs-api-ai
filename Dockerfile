# syntax=docker/dockerfile:1

# ---- Stage 1: install production dependencies only ----
FROM node:26-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
# --ignore-scripts skips the "prepare" script (lefthook is a dev tool, not installed here)
RUN npm ci --omit=dev --ignore-scripts

# ---- Stage 2: runtime image ----
FROM node:26-alpine
ENV NODE_ENV=production \
    API_PROTOCOL=http \
    API_HOST=0.0.0.0 \
    API_PORT=8080
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY src ./src

# Run as the unprivileged user that ships with the node image
USER node
EXPOSE 8080

# Secrets (API_KEY, DATABASE_URL, GOOGLE_GENERATIVE_AI_API_KEY) are NOT baked in:
# pass them at runtime, e.g. with `docker run -e` or your platform's secret manager.
CMD ["node", "src/index.js"]
