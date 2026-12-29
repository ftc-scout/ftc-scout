import { DATA_SOURCE } from "./db/data-source";
import { initDynamicEntities } from "./db/entities/dyn/init";
import express, { text } from "express";
import cors from "cors";
import compression from "compression";
import { apiLoggerMiddleware } from "./db/entities/ApiReq";
import { COMPRESSION, SERVER_PORT } from "./constants";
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
import { errorHandler } from "./rest/error-handler";
import { TaggedResponseCache } from "./caches/tagged-cache";
import { SharedPersistedQueryCache } from "./caches/persisted-queries";
import {
    dropQuickStatsMaterializedViews,
    rebuildQuickStatsMaterializedViews,
} from "./db/quickstats-materialized-view";

export async function syncSchema() {
    await dropQuickStatsMaterializedViews();
    await DATA_SOURCE.synchronize();
    await rebuildQuickStatsMaterializedViews();
}

export async function startServer(runSchemaSync: boolean, runApiSync: boolean, syncDelayMs = 0) {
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

    let apolloServer = new ApolloServer({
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

    app.use("/graphql", apiLoggerMiddleware, expressMiddleware(apolloServer));

    app.post("/analytics", text(), handleAnalytics);

    app.use("/rest/v1", cacheSuccessfulResponses(60));
    setupRest(app);
    setupSiteMap(app);

    app.use("/banners", cacheSuccessfulResponses(3600));
    setupBannerRoutes(app);

    app.use(errorHandler);

    httpServer.listen(SERVER_PORT, () => {
        console.info(`Server started and listening on port ${SERVER_PORT}.`);
    });

    if (runApiSync) {
        if (syncDelayMs > 0) {
            console.error(`!!! API sync paused for ${Math.round(syncDelayMs / 60_000)} min !!!`);
        }
        // The live sync starts even if past seasons failed: it only loads the current season.
        setTimeout(() => {
            fetchPriorSeasons()
                .catch((e) => {
                    console.error("!!! ERROR DURING INITIAL DATA SYNC !!!");
                    console.error(e);
                })
                .finally(() => watchApi());
        }, syncDelayMs);
    }
}

export async function runSchemaSyncOnly() {
    await DATA_SOURCE.initialize();
    initDynamicEntities();
    await syncSchema();
    await DATA_SOURCE.destroy();
}
