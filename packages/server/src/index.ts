process.setMaxListeners(0);

// Backup if all other error catches fail, prevent server from crashing
process.on("unhandledRejection", (reason) => {
    console.error("!!! UNHANDLED PROMISE REJECTION !!!");
    console.error(reason);
});
process.on("uncaughtException", (err) => {
    console.error("!!! UNCAUGHT EXCEPTION !!!");
    console.error(err);
    //  A cluster worker exits and the primary starts a fresh one
    if (cluster.isWorker) process.exit(1);
});

import "dotenv/config";
import cluster from "cluster";
import { SYNC_API, SYNC_DB, WEB_WORKERS } from "./constants";
import { PUBSUB_RELAY } from "./graphql/resolvers/pubsub";

function forkAndWait(role: string) {
    return new Promise<number>((resolve) => {
        cluster.fork({ WORKER_ROLE: role }).on("exit", (code) => resolve(code ?? 1));
    });
}

async function runPrimary() {
    cluster.setupPrimary({ serialization: "advanced" });

    cluster.on("message", (_sender, msg) => {
        if (msg?.type !== PUBSUB_RELAY) return;
        for (let worker of Object.values(cluster.workers ?? {})) {
            if (worker?.isConnected()) worker.send(msg);
        }
    });

    if (SYNC_DB) {
        let code = await forkAndWait("schema");
        if (code != 0) {
            console.error(`Schema sync failed with code ${code}.`);
            process.exit(1);
        }
    }

    let shuttingDown = false;

    // After MAX_SYNC_CRASHES within CRASH_WINDOW_MS, wait SYNC_PAUSE_MS before retrying the sync
    const CRASH_WINDOW_MS = 10 * 60_000;
    const MAX_SYNC_CRASHES = 3;
    const SYNC_PAUSE_MS = 60 * 60_000;
    let syncCrashes: number[] = [];

    let fork = (role: string, syncDelayMs = 0) => {
        let worker = cluster.fork({ WORKER_ROLE: role, SYNC_DELAY_MS: String(syncDelayMs) });
        worker.on("exit", (code, signal) => {
            if (shuttingDown) return;
            let delay = 0;
            if (role == "sync") {
                let now = Date.now();
                syncCrashes = [...syncCrashes, now].filter((t) => now - t < CRASH_WINDOW_MS);
                if (syncCrashes.length >= MAX_SYNC_CRASHES) {
                    delay = SYNC_PAUSE_MS;
                    syncCrashes = [];
                }
            }
            console.error(
                `Worker ${worker.process.pid} (${role}) exited (${signal ?? code}), restarting` +
                    (delay ? ` with the API sync paused for ${delay / 60_000} min.` : ".")
            );
            setTimeout(() => {
                if (!shuttingDown) fork(role, delay);
            }, 1000);
        });
    };

    for (let i = 0; i < WEB_WORKERS; i++) {
        fork(i == 0 ? "sync" : "web");
    }

    let shutdown = (signal: NodeJS.Signals) => {
        if (shuttingDown) return;
        shuttingDown = true;
        for (let worker of Object.values(cluster.workers ?? {})) {
            worker?.process.kill(signal);
        }
        let exitWhenDone = () => {
            if (Object.keys(cluster.workers ?? {}).length == 0) process.exit(0);
        };
        cluster.on("exit", exitWhenDone);
        exitWhenDone();
        setTimeout(() => process.exit(0), 10_000).unref();
    };
    process.on("SIGTERM", shutdown);
    process.on("SIGINT", shutdown);

    console.info(`Started ${WEB_WORKERS} workers.`);
}

async function runWorker() {
    let { runSchemaSyncOnly, startServer } = await import("./server");
    let role = process.env.WORKER_ROLE;
    if (role == "schema") {
        await runSchemaSyncOnly();
        process.exit(0);
    }
    let syncDelayMs = Number(process.env.SYNC_DELAY_MS) || 0;
    await startServer(false, SYNC_API && role == "sync", syncDelayMs);
}

async function main() {
    if (WEB_WORKERS <= 1) {
        let { startServer } = await import("./server");
        await startServer(SYNC_DB, SYNC_API);
    } else if (cluster.isPrimary) {
        await runPrimary();
    } else {
        await runWorker();
    }
}

main().catch((e) => {
    console.error("!!! FATAL ERROR DURING STARTUP !!!");
    console.error(e);
    process.exit(1);
});
