FROM node:24-alpine
WORKDIR /repo
RUN corepack enable
COPY package.json pnpm-workspace.yaml turbo.json tsconfig.base.json ./
COPY apps/customer-web apps/customer-web
COPY packages packages
RUN pnpm install --frozen-lockfile=false
RUN pnpm --filter @smartbank/customer-web build
CMD ["pnpm", "--filter", "@smartbank/customer-web", "start"]
