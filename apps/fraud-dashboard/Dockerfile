FROM node:24-alpine
WORKDIR /repo
RUN corepack enable
COPY package.json pnpm-workspace.yaml turbo.json tsconfig.base.json ./
COPY apps/fraud-dashboard apps/fraud-dashboard
COPY packages packages
RUN pnpm install --frozen-lockfile=false
RUN pnpm --filter @smartbank/fraud-dashboard build
CMD ["pnpm", "--filter", "@smartbank/fraud-dashboard", "start"]
