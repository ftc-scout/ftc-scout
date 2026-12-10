# syntax = docker/dockerfile:1

# Adjust NODE_VERSION as desired
ARG NODE_VERSION=24


# The package files, for the npm installs below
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


# Rebuild canvas so it downloads and uses the correct prebuild
FROM base AS deps
COPY --link --from=manifests / ./
RUN --mount=type=cache,target=/root/.npm \
    npm ci --omit=dev --ignore-scripts && npm rebuild canvas


# Use the Node build for the target architecture as a starting ground
FROM --platform=$BUILDPLATFORM node:${NODE_VERSION}-slim AS build
WORKDIR /app
ENV NODE_ENV="production"
COPY --link --from=manifests / ./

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
