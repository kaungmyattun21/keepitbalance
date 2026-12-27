FROM public.ecr.aws/lambda/nodejs:24 AS workspace
WORKDIR /workspace
RUN npm install --global pnpm@9.15.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY backend/package.json backend/
COPY packages/shared/package.json packages/shared/

FROM workspace AS dependencies
# Optional peers pull Prisma CLI and Vitest into a plain production install.
RUN pnpm --filter backend... install --prod --no-optional --frozen-lockfile

FROM workspace AS build
RUN pnpm --filter backend... install --frozen-lockfile
# Sharp distributes its native runtime as optional, platform-specific packages.
RUN mkdir /native && cp -RL node_modules/.pnpm/node_modules/@img/sharp*-linux-x64 /native/
COPY packages/shared/ packages/shared/
RUN pnpm --filter @keepitbalance/shared build
COPY backend/prisma.config.ts backend/tsconfig*.json backend/
COPY backend/prisma/schema.prisma backend/prisma/
COPY backend/src/ backend/src/
RUN pnpm --filter backend db:generate
RUN pnpm --filter backend build --sourceMap false

FROM public.ecr.aws/lambda/nodejs:24
# Keep pnpm's relative links between the workspace and its virtual store intact.
COPY --from=dependencies /workspace/ ${LAMBDA_TASK_ROOT}/
COPY --from=build /native/ node_modules/@img/
COPY --from=build /workspace/packages/shared/dist/ packages/shared/dist/
COPY --from=build /workspace/backend/dist/ backend/dist/
CMD ["backend/dist/lambda/api.handler"]
