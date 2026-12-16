import type { ApolloServerPlugin, GraphQLResponse } from "@apollo/server";
import { HeaderMap } from "@apollo/server";
import type { NextFunction, Request, Response } from "express";
import { LimitError, UncachedLimits } from "./limiter";

function limitResponse(error: LimitError): GraphQLResponse {
    let headers = new HeaderMap();
    headers.set("retry-after", String(error.retryAfterSeconds));
    headers.set("cache-control", "no-store");
    return {
        http: { status: error.status, headers },
        body: {
            kind: "single",
            singleResult: {
                errors: [
                    {
                        message: error.message,
                        extensions: { code: error.code, retryAfter: error.retryAfterSeconds },
                    },
                ],
            },
        },
    };
}

/** Queue/rate-limit for graphql */
export function uncachedRateLimitPlugin(limits: UncachedLimits): ApolloServerPlugin {
    return {
        async requestDidStart() {
            let release: (() => void) | null = null;
            let done = () => {
                release?.();
                release = null;
            };

            return {
                async responseForOperation() {
                    try {
                        release = await limits.admit();
                        return null;
                    } catch (e) {
                        if (e instanceof LimitError) return limitResponse(e);
                        throw e;
                    }
                },
                async willSendResponse() {
                    done();
                },
                async didEncounterErrors() {
                    done();
                },
            };
        },
    };
}

/** Queue/rate-limit for rest api */
export function uncachedRateLimitMiddleware(limits: UncachedLimits) {
    return (_req: Request, res: Response, next: NextFunction) => {
        limits.admit().then(
            (release) => {
                res.once("finish", release);
                res.once("close", release);
                next();
            },
            (e) => {
                if (!(e instanceof LimitError)) return next(e);
                res.status(e.status)
                    .set("retry-after", String(e.retryAfterSeconds))
                    .set("cache-control", "no-store")
                    .json({ error: e.message, code: e.code, retryAfter: e.retryAfterSeconds });
            }
        );
    };
}
