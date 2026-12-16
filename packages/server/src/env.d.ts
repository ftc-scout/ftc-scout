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
        RATE_LIMIT_UNCACHED_PER_MINUTE?: string;
        UNCACHED_MAX_CONCURRENT?: string;
        UNCACHED_MAX_QUEUE?: string;
        UNCACHED_QUEUE_TIMEOUT_MS?: string;
        RATE_LIMIT_IP_HEADER?: string;
        RATE_LIMIT_IP_HEADER_CLOUDFLARE_ONLY?: string;
        RATE_LIMIT_SSR_SECRET?: string;
        RATE_LIMIT_BYPASS_TOKENS?: string;
        RATE_LIMIT_EXEMPT_IPS?: string;

        // Cloudflare R2 (optional)
        R2_ACCOUNT_ID?: string;
        R2_ENDPOINT?: string;
        R2_ACCESS_KEY_ID?: string;
        R2_SECRET_ACCESS_KEY?: string;
        R2_BUCKET?: string;
        R2_PUBLIC_URL?: string;
    }
}
