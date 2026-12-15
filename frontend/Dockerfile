FROM node:24-alpine AS initial

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

RUN chown node:node /app
COPY --chown=node:node . .

FROM initial AS development

ENV NODE_ENV=development

USER node

EXPOSE 3000

CMD ["npm", "run", "dev", "--", "--hostname", "0.0.0.0"]
