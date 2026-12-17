# Shared Node base and lockfile for reproducible installs.
FROM node:24-bookworm-slim AS base

WORKDIR /app
COPY package.json package-lock.json ./

# Local development image.
FROM base AS development

ENV NODE_ENV=development
RUN npm ci

COPY . .

EXPOSE 5000
CMD ["npm", "start"]

# Install only runtime packages for the production image.
FROM base AS production-dependencies

ENV NODE_ENV=production
RUN npm ci --omit=dev

# Production runtime. Node 24 runs this TypeScript source directly.
FROM node:24-bookworm-slim AS production

WORKDIR /app
ENV NODE_ENV=production \
    PORT=5000 

COPY --from=production-dependencies --chown=node:node /app/node_modules ./node_modules
COPY --chown=node:node package.json ./package.json
COPY --chown=node:node config ./config
COPY --chown=node:node controllers ./controllers
COPY --chown=node:node middleware ./middleware
COPY --chown=node:node models ./models
COPY --chown=node:node routes ./routes
COPY --chown=node:node server.ts ./server.ts

USER node

EXPOSE 5000
CMD ["npm", "start"]
