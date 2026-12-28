export const IS_PROD = process.env.NODE_ENV === "production";
export const IS_DEV = !IS_PROD;

export const DATABASE_URL = process.env.DATABASE_URL;
export const FTC_API_KEY = process.env.FTC_API_KEY;
export const SERVER_PORT = +process.env.PORT;

export const LOGGING = process.env.LOGGING === "1";
export const SYNC_DB = process.env.SYNC_DB === "1";
export const SYNC_API = process.env.SYNC_API !== "0";
export const CACHE_REQ = process.env.CACHE_REQ === "1" && IS_DEV;

export const FRONTEND_CODE = process.env.FRONTEND_CODE;
export const DB_TIMEOUT = +(process.env.DB_TIMEOUT ?? 30_000);
export const DB_POOL_SIZE = +(process.env.DB_POOL_SIZE ?? 10);
export const COMPRESSION = process.env.COMPRESSION !== "0";
export const WEB_WORKERS = Math.max(1, Math.floor(+(process.env.WEB_WORKERS ?? 1)) || 1);

// Cloudflare R2, avatars are copied here. Without all of these, avatars are linked from FIRST.
export const R2_ACCOUNT_ID = process.env.R2_ACCOUNT_ID;
// Replaces the account endpoint (R2_ACCOUNT_ID isn't needed then), e.g. a local S3 server.
export const R2_ENDPOINT = process.env.R2_ENDPOINT || undefined;
export const R2_ACCESS_KEY_ID = process.env.R2_ACCESS_KEY_ID;
export const R2_SECRET_ACCESS_KEY = process.env.R2_SECRET_ACCESS_KEY;
export const R2_BUCKET = process.env.R2_BUCKET;
export const R2_PUBLIC_URL = process.env.R2_PUBLIC_URL?.replace(/\/+$/, "");

// Public R2 bucket with database backups. The server lists it and links to BACKUPS_PUBLIC_URL.
// Uses R2_ACCOUNT_ID or R2_ENDPOINT. The keys default to the R2_* ones.
export const BACKUPS_BUCKET = process.env.BACKUPS_BUCKET;
export const BACKUPS_PREFIX = process.env.BACKUPS_PREFIX ?? "";
export const BACKUPS_PUBLIC_URL = process.env.BACKUPS_PUBLIC_URL?.replace(/\/+$/, "");
export const BACKUPS_ACCESS_KEY_ID = process.env.BACKUPS_ACCESS_KEY_ID || R2_ACCESS_KEY_ID;
export const BACKUPS_SECRET_ACCESS_KEY =
    process.env.BACKUPS_SECRET_ACCESS_KEY || R2_SECRET_ACCESS_KEY;
