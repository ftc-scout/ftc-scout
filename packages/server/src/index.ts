process.setMaxListeners(0);
import "dotenv/config";
import { SYNC_API, SYNC_DB } from "./constants";
import { startServer } from "./server";

startServer(SYNC_DB, SYNC_API);
