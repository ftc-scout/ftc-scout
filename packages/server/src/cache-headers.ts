import type { NextFunction, Request, Response } from "express";

export function cacheSuccessfulResponses(maxAge: number) {
    return (_req: Request, res: Response, next: NextFunction) => {
        let writeHead = res.writeHead;
        res.writeHead = function (this: Response, ...args: any[]) {
            let status = typeof args[0] == "number" ? args[0] : res.statusCode;
            if (status < 400 && !res.hasHeader("cache-control")) {
                res.setHeader("cache-control", `public, max-age=${maxAge}`);
            }
            return (writeHead as Function).apply(this, args);
        } as typeof res.writeHead;
        next();
    };
}
