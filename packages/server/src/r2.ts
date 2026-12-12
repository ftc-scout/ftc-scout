import { DeleteObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import {
    R2_ACCESS_KEY_ID,
    R2_ACCOUNT_ID,
    R2_BUCKET,
    R2_ENDPOINT,
    R2_PUBLIC_URL,
    R2_SECRET_ACCESS_KEY,
} from "./constants";

const R2_SETTINGS = {
    "R2_ACCOUNT_ID or R2_ENDPOINT": R2_ACCOUNT_ID || R2_ENDPOINT,
    R2_ACCESS_KEY_ID,
    R2_SECRET_ACCESS_KEY,
    R2_BUCKET,
    R2_PUBLIC_URL,
};
const MISSING_SETTINGS = Object.entries(R2_SETTINGS)
    .filter(([_, v]) => !v)
    .map(([k]) => k);

export const R2_ENABLED = MISSING_SETTINGS.length == 0;

if (!R2_ENABLED && MISSING_SETTINGS.length < Object.keys(R2_SETTINGS).length) {
    console.warn(`R2 is disabled because ${MISSING_SETTINGS.join(", ")} is not set.`);
}

const client = R2_ENABLED
    ? new S3Client({
          region: "auto",
          endpoint: R2_ENDPOINT ?? `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
          forcePathStyle: !!R2_ENDPOINT,
          credentials: {
              accessKeyId: R2_ACCESS_KEY_ID!,
              secretAccessKey: R2_SECRET_ACCESS_KEY!,
          },
      })
    : null;

export function r2PublicUrl(key: string): string | null {
    return R2_ENABLED ? `${R2_PUBLIC_URL}/${key}` : null;
}

export async function r2Put(
    key: string,
    body: Uint8Array,
    contentType: string,
    cacheControl: string
): Promise<void> {
    if (!client) throw new Error("R2 is not configured.");
    await client.send(
        new PutObjectCommand({
            Bucket: R2_BUCKET,
            Key: key,
            Body: body,
            ContentType: contentType,
            CacheControl: cacheControl,
        })
    );
}

export async function r2Delete(key: string): Promise<void> {
    if (!client) throw new Error("R2 is not configured.");
    await client.send(new DeleteObjectCommand({ Bucket: R2_BUCKET, Key: key }));
}
