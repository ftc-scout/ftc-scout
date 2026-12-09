# syntax = docker/dockerfile:1

# Adjust NODE_VERSION as desired
ARG NODE_VERSION=24
FROM node:${NODE_VERSION}-slim AS base

LABEL fly_launch_runtime="Node.js"

# Node.js app lives here
WORKDIR /app

# Set production environment
ENV NODE_ENV="production"

COPY --link package.json package-lock.json ./
COPY --link packages/common/package.json packages/common/package.json
COPY --link packages/server/package.json packages/server/package.json
COPY --link packages/web/package.json packages/web/package.json


FROM base AS deps
RUN --mount=type=cache,target=/root/.npm \
    npm ci --omit=dev --ignore-scripts && npm rebuild canvas


FROM --platform=$BUILDPLATFORM base AS build

RUN --mount=type=cache,target=/root/.npm npm ci --include=dev --ignore-scripts

COPY --link . .

# Build application
RUN npm run common:build && npm run server:build

RUN rm -rf node_modules packages/*/node_modules


# Final stage for app image
FROM base

# Needed for the arm version of server for canvas to work
RUN apt-get update -qq && apt-get install -y --no-install-recommends libexpat1 && rm -rf /var/lib/apt/lists/*

COPY --link --from=deps /app /app
COPY --link --from=build /app /app

# Start the server by default, this can be overwritten at runtime
EXPOSE 8080
CMD [ "npm", "run", "server:start" ]
