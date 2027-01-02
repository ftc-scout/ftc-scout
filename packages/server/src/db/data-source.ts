import { DataSource } from "typeorm";
import { DATABASE_URL, DB_POOL_SIZE, DB_TIMEOUT, LOGGING } from "../constants";
import { ENTITIES } from "./entities";
import { PrivateSchema1798904097321 } from "./migrations/1798904097321-PrivateSchema";
import { SnakeNamingStrategy } from "typeorm-naming-strategies";

export const DATA_SOURCE = new DataSource({
    type: "postgres",
    url: DATABASE_URL,
    synchronize: false, // schema sync runs manually in index.ts so quickstats views can be dropped first
    logging: LOGGING,
    entities: ENTITIES,
    migrations: [PrivateSchema1798904097321],
    namingStrategy: new SnakeNamingStrategy(),
    extra: {
        max: DB_POOL_SIZE,
        statement_timeout: DB_TIMEOUT,
        idle_in_transaction_session_timeout: DB_TIMEOUT,
    },
});
