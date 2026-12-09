# syntax = docker/dockerfile:1

# Adjust NODE_VERSION as desired
ARG NODE_VERSION=24


FROM scratch AS manifests
COPY package.json package-lock.json /
COPY packages/common/package.json /packages/common/
COPY packages/server/package.json /packages/server/
COPY packages/web/package.json /packages/web/


FROM node:${NODE_VERSION}-slim AS base

LABEL fly_launch_runtime="Node.js"

# Node.js app lives here
WORKDIR /app

# Set production environment
ENV NODE_ENV="production"


FROM base AS deps
COPY --link --from=manifests / ./
RUN --mount=type=cache,target=/root/.npm npm ci --omit=dev --ignore-scripts


FROM --platform=$BUILDPLATFORM node:${NODE_VERSION}-slim AS build
WORKDIR /app
ENV NODE_ENV="production"
COPY --link --from=manifests / ./

RUN --mount=type=cache,target=/root/.npm npm ci --include=dev --ignore-scripts

# Switch between codegen files between old and docker version
ARG CODEGEN_ENV=ci
ARG SVELTE_CONFIG_ENV=prod

COPY --link . .
COPY ./packages/web/codegen.yml.${CODEGEN_ENV} ./packages/web/codegen.yml
COPY ./packages/web/svelte.config.js.${SVELTE_CONFIG_ENV} ./packages/web/svelte.config.js

# Build application
RUN npm run common:build
RUN if [ "$CODEGEN_ENV" = ci ] && [ ! -f packages/web/schema.graphql ]; then \
        npm run server:build && npm run server:schema; \
    fi
RUN npm run web:gen
RUN npm run web:build

RUN rm -rf node_modules packages/*/node_modules


# Final stage for app image
FROM base

COPY --link --from=deps /app /app
COPY --link --from=build /app /app

# Start the server by default, this can be overwritten at runtime
EXPOSE 3000
CMD [ "npm", "run", "web:start" ]
