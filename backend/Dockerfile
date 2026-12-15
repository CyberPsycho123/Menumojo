
# Common base
FROM node:24-bookworm-slim AS base

WORKDIR /app

COPY package.json package-lock.json ./


# Development stage
FROM base AS development

ENV NODE_ENV=development

RUN npm ci

COPY . .

EXPOSE 5000

CMD ["npm", "run", "dev"]


# Build stage
FROM base AS build

RUN npm ci

COPY . .

RUN npm run build


# Production dependencies
FROM base AS production-dependencies

ENV NODE_ENV=production

RUN npm ci --omit=dev


# Production runtime
FROM node:24-bookworm-slim AS production

WORKDIR /app

ENV NODE_ENV=production \
    PORT=5000 

COPY --from=production-dependencies --chown=node:node /app/node_modules ./node_modules

COPY --from=build --chown=node:node /app/dist ./dist

COPY --chown=node:node package.json ./

USER node

EXPOSE 5000

CMD ["node", "dist/server.js"]
