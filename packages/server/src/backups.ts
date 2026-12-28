import type * as core from "express-serve-static-core";
import { ListObjectsV2Command, S3Client } from "@aws-sdk/client-s3";
import {
    BACKUPS_ACCESS_KEY_ID,
    BACKUPS_BUCKET,
    BACKUPS_PREFIX,
    BACKUPS_PUBLIC_URL,
    BACKUPS_SECRET_ACCESS_KEY,
    R2_ACCOUNT_ID,
    R2_ENDPOINT,
} from "./constants";

const PREFIX = BACKUPS_PREFIX.replace(/^\/+/, "").replace(/\/+$/, "");
const KEY_PREFIX = PREFIX ? PREFIX + "/" : "";

const SETTINGS = {
    "R2_ACCOUNT_ID or R2_ENDPOINT": R2_ACCOUNT_ID || R2_ENDPOINT,
    BACKUPS_BUCKET,
    BACKUPS_PUBLIC_URL,
    "BACKUPS_ACCESS_KEY_ID or R2_ACCESS_KEY_ID": BACKUPS_ACCESS_KEY_ID,
    "BACKUPS_SECRET_ACCESS_KEY or R2_SECRET_ACCESS_KEY": BACKUPS_SECRET_ACCESS_KEY,
};
const MISSING = Object.entries(SETTINGS)
    .filter(([_, v]) => !v)
    .map(([k]) => k);

export const BACKUPS_ENABLED = MISSING.length == 0;

if (!BACKUPS_ENABLED && (BACKUPS_BUCKET || BACKUPS_PUBLIC_URL)) {
    console.warn(`Backup downloads are disabled because ${MISSING.join(", ")} is not set.`);
}

const client = BACKUPS_ENABLED
    ? new S3Client({
          region: "auto",
          endpoint: R2_ENDPOINT ?? `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
          forcePathStyle: !!R2_ENDPOINT,
          credentials: {
              accessKeyId: BACKUPS_ACCESS_KEY_ID!,
              secretAccessKey: BACKUPS_SECRET_ACCESS_KEY!,
          },
      })
    : null;

// Backups are made a few times a day, so listing the bucket every few minutes is enough.
const CACHE_S = 5 * 60;

export type Backup = {
    name: string;
    size: number;
    lastModified: string;
    url: string;
};

let listCache: { at: number; backups: Promise<Backup[]> } | null = null;

async function fetchBackups(): Promise<Backup[]> {
    let backups: Backup[] = [];
    let token: string | undefined;
    do {
        let page = await client!.send(
            new ListObjectsV2Command({
                Bucket: BACKUPS_BUCKET,
                Prefix: KEY_PREFIX,
                // Not recursive, only top level in the prefix folder
                Delimiter: "/",
                ContinuationToken: token,
            })
        );
        for (let obj of page.Contents ?? []) {
            if (!obj.Key || obj.Key.endsWith("/")) continue;
            let name = obj.Key.slice(KEY_PREFIX.length);
            backups.push({
                name,
                size: obj.Size ?? 0,
                lastModified: (obj.LastModified ?? new Date(0)).toISOString(),
                url: `${BACKUPS_PUBLIC_URL}/${obj.Key.split("/").map(encodeURIComponent).join("/")}`,
            });
        }
        token = page.IsTruncated ? page.NextContinuationToken : undefined;
    } while (token);

    return backups.sort((a, b) => b.lastModified.localeCompare(a.lastModified));
}

export function listBackups(): Promise<Backup[]> {
    if (!listCache || Date.now() - listCache.at > CACHE_S * 1000) {
        let backups = fetchBackups();
        listCache = { at: Date.now(), backups };
        // Don't keep a failed listing around for the whole cache time.
        backups.catch(() => {
            if (listCache?.backups == backups) listCache = null;
        });
    }
    return listCache.backups;
}

function backupRoute(handle: (backups: Backup[], res: core.Response) => void) {
    return async (_req: core.Request, res: core.Response) => {
        if (!BACKUPS_ENABLED) {
            res.status(404).json({ error: "Backups are not available." });
            return;
        }
        let backups: Backup[];
        try {
            backups = await listBackups();
        } catch (e) {
            console.error("Listing backups failed.", e);
            res.status(503).json({ error: "Backups are unavailable right now." });
            return;
        }
        res.setHeader("cache-control", `public, max-age=${CACHE_S}`);
        handle(backups, res);
    };
}

export function setupBackupRoutes(app: core.Express) {
    app.get(
        "/backups",
        backupRoute((backups, res) => res.json(backups))
    );

    // A stable link for scripts: always the newest backup.
    app.get(
        "/backups/latest",
        backupRoute((backups, res) => {
            if (backups.length) res.redirect(302, backups[0].url);
            else res.status(404).json({ error: "There are no backups yet." });
        })
    );
}
