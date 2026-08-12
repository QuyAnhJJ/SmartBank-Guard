FROM node:24-alpine
WORKDIR /repo
RUN corepack enable
COPY package.json pnpm-workspace.yaml turbo.json tsconfig.base.json ./
COPY apps/fraud-worker apps/fraud-worker
COPY packages packages
RUN pnpm install --frozen-lockfile=false
RUN pnpm --filter @smartbank/fraud-worker build
CMD ["pnpm", "--filter", "@smartbank/fraud-worker", "start"]
