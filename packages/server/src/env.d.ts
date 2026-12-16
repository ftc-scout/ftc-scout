declare namespace NodeJS {
    export interface ProcessEnv {
        // interaction
        DATABASE_URL: string;
        FTC_API_KEY: string;
        PORT: string;

        // switches
        LOGGING: string;
        SYNC_DB: string;
        SYNC_API: string;
        CACHE_REQ: string;

        // Secrets
        FRONTEND_CODE: string;

        // Limits for uncached requests (optional, see .env.example)
        UNCACHED_MAX_CONCURRENT?: string;
        UNCACHED_MAX_QUEUE?: string;
        UNCACHED_QUEUE_TIMEOUT_MS?: string;

        // Cloudflare R2 (optional)
        R2_ACCOUNT_ID?: string;
        R2_ENDPOINT?: string;
        R2_ACCESS_KEY_ID?: string;
        R2_SECRET_ACCESS_KEY?: string;
        R2_BUCKET?: string;
        R2_PUBLIC_URL?: string;
    }
}
