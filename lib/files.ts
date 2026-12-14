import { and, count, eq, gt, inArray, isNull, lt, or } from "drizzle-orm";
import { getDb, schema } from "./db";
import { EXAMPLE_FILES } from "./db/seed";
import { getStorage } from "./storage";

const { files, solutions } = schema;

const SAMPLE_URLS = new Map(EXAMPLE_FILES.map((f) => [f.id, `/samples/${f.name}.glb`]));

/** Direct public URL for a stored file. Sample 3D models skip the /files/[id] redirect hop. */
export function fileUrl(id: string): string {
  return SAMPLE_URLS.get(id) ?? `/files/${id}`;
}

export const LIMITS = {
  image: 5 * 1024 * 1024,
  model: 10 * 1024 * 1024,
  perDay: Number(process.env.UPLOAD_DAILY_LIMIT) || 30,
};

export type FileKind = "image" | "model";
export type UploadError = "too_big" | "bad_type" | "limit";

const startsWith = (b: Uint8Array, sig: number[], at = 0) => sig.every((v, i) => b[at + i] === v);

/** Decides the type from the file's first bytes, never from its name or what the browser claims. */
export function sniff(b: Uint8Array): { kind: FileKind; contentType: string } | null {
  if (startsWith(b, [0x89, 0x50, 0x4e, 0x47])) return { kind: "image", contentType: "image/png" };
  if (startsWith(b, [0xff, 0xd8, 0xff])) return { kind: "image", contentType: "image/jpeg" };
  if (startsWith(b, [0x52, 0x49, 0x46, 0x46]) && startsWith(b, [0x57, 0x45, 0x42, 0x50], 8)) return { kind: "image", contentType: "image/webp" };
  if (startsWith(b, [0x67, 0x6c, 0x54, 0x46])) return { kind: "model", contentType: "model/gltf-binary" }; // "glTF" = a .glb 3D model
  return null;
}

export async function saveUpload(ownerId: string, bytes: Uint8Array): Promise<{ id: string; kind: FileKind } | { error: UploadError }> {
  const type = sniff(bytes);
  if (!type) return { error: "bad_type" };
  if (bytes.byteLength > LIMITS[type.kind]) return { error: "too_big" };

  const db = await getDb();
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [{ n }] = await db.select({ n: count() }).from(files).where(and(eq(files.ownerId, ownerId), gt(files.createdAt, since)));
  if (n >= LIMITS.perDay) return { error: "limit" };

  const id = crypto.randomUUID().replace(/-/g, "");
  await getStorage().put(id, bytes, type.contentType);
  await db.insert(files).values({ id, ownerId, kind: type.kind, contentType: type.contentType, size: bytes.byteLength });
  return { id, kind: type.kind };
}

/** Reads enough chunks from a stream to sniff the magic header without buffering the whole file. */
async function sniffStream(stream: ReadableStream<Uint8Array>): Promise<{ contentType: string; body: ReadableStream<Uint8Array> } | null> {
  const reader = stream.getReader();
  const headChunks: Uint8Array[] = [];
  let headLen = 0;
  while (headLen < 12) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value && value.byteLength > 0) {
      headChunks.push(value);
      headLen += value.byteLength;
    }
  }
  const head = new Uint8Array(Math.min(headLen, 12));
  let offset = 0;
  for (const chunk of headChunks) {
    const take = Math.min(chunk.byteLength, head.byteLength - offset);
    head.set(chunk.subarray(0, take), offset);
    offset += take;
    if (offset >= head.byteLength) break;
  }
  const detected = sniff(head);
  if (!detected) {
    await reader.cancel().catch(() => {});
    return null;
  }
  let index = 0;
  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      if (index < headChunks.length) {
        controller.enqueue(headChunks[index++]);
        return;
      }
      const { done, value } = await reader.read();
      if (done) controller.close();
      else controller.enqueue(value);
    },
    cancel(reason) {
      return reader.cancel(reason);
    },
  });
  return { contentType: detected.contentType, body };
}

/**
 * Opens an uploaded file straight from storage (no database roundtrip), streaming bytes out
 * and using R2 httpMetadata.contentType (or magic-byte sniffing for older objects).
 */
export async function readUploadStream(id: string): Promise<{ body: ReadableStream<Uint8Array> | Uint8Array; size: number; contentType: string; etag?: string } | null> {
  if (!/^[a-z0-9]{32}$/.test(id)) return null;
  const obj = await getStorage().open(id);
  if (!obj) return null;
  if (obj.contentType) {
    return { body: obj.body, size: obj.size, contentType: obj.contentType, etag: obj.etag };
  }
  if (obj.body instanceof Uint8Array) {
    const detected = sniff(obj.body);
    return detected ? { body: obj.body, size: obj.size, contentType: detected.contentType, etag: obj.etag } : null;
  }
  const sniffed = await sniffStream(obj.body);
  return sniffed ? { body: sniffed.body, size: obj.size, contentType: sniffed.contentType, etag: obj.etag } : null;
}

/** Deletes uploaded files for good: the database rows and the bytes in storage. */
export async function deleteUploads(ids: (string | null | undefined)[]) {
  const real = ids.filter((id): id is string => !!id);
  if (real.length === 0) return;
  await (await getDb()).delete(files).where(inArray(files.id, real));
  await Promise.all(real.map((id) => getStorage().remove(id)));
}

/**
 * Deletes uploads that no solution uses: a picture someone chose and then swapped or never posted.
 * Six hours leaves plenty of time for a pitch that is still being written.
 */
export async function deleteUnusedUploads() {
  const db = await getDb();
  const cutoff = new Date(Date.now() - 6 * 60 * 60 * 1000);
  const unused = await db
    .select({ id: files.id })
    .from(files)
    .leftJoin(solutions, or(eq(solutions.imageId, files.id), eq(solutions.modelId, files.id)))
    .where(and(isNull(solutions.id), lt(files.createdAt, cutoff)));
  await deleteUploads(unused.map((f) => f.id));
}
