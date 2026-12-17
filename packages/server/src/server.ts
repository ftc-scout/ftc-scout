import { DATA_SOURCE } from "./db/data-source";
import { initDynamicEntities } from "./db/entities/dyn/init";
import express, { text } from "express";
import cors from "cors";
import compression from "compression";
import { apiLoggerMiddleware } from "./db/entities/ApiReq";
import {
    COMPRESSION,
    RATE_LIMIT_BYPASS_TOKENS,
    RATE_LIMIT_EXEMPT_IPS,
    RATE_LIMIT_IP_HEADER,
    RATE_LIMIT_IP_HEADER_CLOUDFLARE_ONLY,
    RATE_LIMIT_SSR_SECRET,
    SERVER_PORT,
    UNCACHED_MAX_CONCURRENT,
    UNCACHED_MAX_QUEUE,
    UNCACHED_QUEUE_TIMEOUT_MS,
} from "./constants";
import { ApolloServer } from "@apollo/server";
import { ApolloServerPluginLandingPageLocalDefault } from "@apollo/server/plugin/landingPage/default";
import { expressMiddleware } from "@apollo/server/express4";
import { GQL_SCHEMA } from "./graphql/schema";
import { fetchPriorSeasons, watchApi } from "./ftc-api/watch";
import { setupBannerRoutes } from "./banner";
import { cacheSuccessfulResponses } from "./cache-headers";
import { handleAnalytics } from "./analytics";
import { setupRest } from "./rest/setupRest";
import { createServer } from "http";
import { WebSocketServer } from "ws";
import { useServer } from "graphql-ws/lib/use/ws";
import { ApolloServerPluginDrainHttpServer } from "@apollo/server/plugin/drainHttpServer";
import { setupSiteMap } from "./sitemap/setupSitemap";
import { InMemoryLRUCache } from "@apollo/utils.keyvaluecache";
import { responseCachePlugin } from "./caches/response-cache-plugin";
import { TaggedResponseCache } from "./caches/tagged-cache";
import { SharedPersistedQueryCache } from "./caches/persisted-queries";
import { UncachedLimits } from "./rate-limit/limiter";
import { ClientIdentifier } from "./rate-limit/client";
import { clientBuckets } from "./rate-limit/shared-buckets";
import {
    RateLimitContext,
    uncachedRateLimitMiddleware,
    uncachedRateLimitPlugin,
} from "./rate-limit/middleware";
import {
    dropQuickStatsMaterializedViews,
    rebuildQuickStatsMaterializedViews,
} from "./db/quickstats-materialized-view";

export async function syncSchema() {
    await dropQuickStatsMaterializedViews();
    await DATA_SOURCE.synchronize();
    await rebuildQuickStatsMaterializedViews();
}

export async function startServer(runSchemaSync: boolean, runApiSync: boolean) {
    await DATA_SOURCE.initialize();
    initDynamicEntities();
    if (runSchemaSync) {
        await syncSchema();
    }

    let app = express();

    app.use(
        // Allow requests from our webpage.
        cors({
            // origin: "*",
            origin: true,
            credentials: false,
            maxAge: 86400,
        })
    );
    if (COMPRESSION) {
        app.use(compression());
    }
    app.use(express.json());

    let httpServer = createServer(app);
    let wsServer = new WebSocketServer({
        server: httpServer,
        path: "/graphql",
    });

    const serverCleanup = useServer({ schema: GQL_SCHEMA }, wsServer);

    const serverCache = new InMemoryLRUCache({
        maxSize: Math.pow(2, 20) * 20,
    });
    const responseCache = new TaggedResponseCache(Math.pow(2, 20) * 100);
    const persistedQueryCache = new SharedPersistedQueryCache(Math.pow(2, 20) * 20);

    const uncachedLimits = new UncachedLimits({
        clientBuckets: clientBuckets(),
        maxConcurrent: UNCACHED_MAX_CONCURRENT,
        maxQueue: UNCACHED_MAX_QUEUE,
        queueTimeoutMs: UNCACHED_QUEUE_TIMEOUT_MS,
    });
    const clients = new ClientIdentifier({
        ipHeader: RATE_LIMIT_IP_HEADER,
        ipHeaderCloudflareOnly: RATE_LIMIT_IP_HEADER_CLOUDFLARE_ONLY,
        ssrSecret: RATE_LIMIT_SSR_SECRET,
        bypassTokens: RATE_LIMIT_BYPASS_TOKENS,
        exemptIps: RATE_LIMIT_EXEMPT_IPS,
    });

    let apolloServer = new ApolloServer<RateLimitContext>({
        introspection: true,
        schema: GQL_SCHEMA,
        cache: serverCache,
        persistedQueries: {
            ttl: null,
            cache: persistedQueryCache,
        },
        plugins: [
            ApolloServerPluginLandingPageLocalDefault({
                footer: false,
                embed: { runTelemetry: false, endpointIsEditable: false },
            }),
            responseCachePlugin(responseCache),
            // After the response cache
            ...(uncachedLimits.enabled ? [uncachedRateLimitPlugin(uncachedLimits)] : []),
            ApolloServerPluginDrainHttpServer({ httpServer }),
            {
                async serverWillStart() {
                    return {
                        async drainServer() {
                            await serverCleanup.dispose();
                        },
                    };
                },
            },
        ],
    });

    await apolloServer.start();

    app.use(
        "/graphql",
        apiLoggerMiddleware,
        expressMiddleware(apolloServer, {
            context: async ({ req }) => ({ rateLimitKey: clients.key(req) }),
        })
    );

    app.post("/analytics", text(), handleAnalytics);

    if (uncachedLimits.enabled) {
        app.use("/rest/v1", uncachedRateLimitMiddleware(uncachedLimits, clients));
    }
    app.use("/rest/v1", cacheSuccessfulResponses(60));
    setupRest(app);
    setupSiteMap(app);

    app.use("/banners", cacheSuccessfulResponses(3600));
    setupBannerRoutes(app);

    httpServer.listen(SERVER_PORT, () => {
        console.info(`Server started and listening on port ${SERVER_PORT}.`);
    });

    if (runApiSync) {
        await fetchPriorSeasons();
        await watchApi();
    }
}

export async function runSchemaSyncOnly() {
    await DATA_SOURCE.initialize();
    initDynamicEntities();
    await syncSchema();
    await DATA_SOURCE.destroy();
}
