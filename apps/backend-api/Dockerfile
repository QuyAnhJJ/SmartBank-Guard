FROM node:24-alpine AS deps
WORKDIR /repo
RUN corepack enable
COPY package.json pnpm-workspace.yaml turbo.json tsconfig.base.json ./
COPY apps/backend-api/package.json apps/backend-api/package.json
COPY packages packages
RUN pnpm install --frozen-lockfile=false

FROM deps AS build
COPY apps/backend-api apps/backend-api
RUN pnpm --filter @smartbank/database db:generate
RUN pnpm --filter @smartbank/backend-api build

FROM node:24-alpine
WORKDIR /repo
RUN corepack enable
COPY --from=build /repo/package.json package.json
COPY --from=build /repo/pnpm-workspace.yaml pnpm-workspace.yaml
COPY --from=build /repo/turbo.json turbo.json
COPY --from=build /repo/tsconfig.base.json tsconfig.base.json
COPY --from=build /repo/node_modules node_modules
COPY --from=build /repo/apps/backend-api/node_modules apps/backend-api/node_modules
COPY --from=build /repo/packages packages
COPY --from=build /repo/apps/backend-api/dist apps/backend-api/dist
CMD ["node", "apps/backend-api/dist/apps/backend-api/src/main.js"]
