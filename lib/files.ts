import { and, eq, gt, inArray, lt, notExists, or, sql } from "drizzle-orm";
import { getDb, schema } from "./db";
import { withPersonLock } from "./db/lock";
import { EXAMPLE_FILES } from "./sample-files";
import { sanitizeUpload, sniff, type FileKind } from "./sanitize-file";
import { getStorage } from "./storage";

export { sniff, type FileKind };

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

export type UploadError = "too_big" | "bad_type" | "limit";

export async function saveUpload(ownerId: string, bytes: Uint8Array): Promise<{ id: string; kind: FileKind } | { error: UploadError }> {
  if (bytes.byteLength > LIMITS.model) return { error: "too_big" };
  const clean = sanitizeUpload(bytes);
  if (!clean) return { error: "bad_type" };
  if (clean.bytes.byteLength > LIMITS[clean.kind]) return { error: "too_big" };

  const db = await getDb();
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  // Cheap early stop so someone over the limit cannot keep writing to storage; the locked count below decides races.
  const recent = await db.$count(files, and(eq(files.ownerId, ownerId), gt(files.createdAt, since)));
  if (recent >= LIMITS.perDay) return { error: "limit" };
  const id = crypto.randomUUID().replace(/-/g, "");
  await getStorage().put(id, clean.bytes, clean.contentType);
  try {
    const inserted = await withPersonLock(db, `upload:${ownerId}`, (tx) => tx.execute<{ id: string }>(sql`
      with recent as (
        select count(*)::int as n from ${files}
        where ${files.ownerId} = ${ownerId} and ${files.createdAt} > ${since}
      )
      insert into ${files} (id, owner_id, kind, content_type, size)
      select ${id}, ${ownerId}, ${clean.kind}, ${clean.contentType}, ${clean.bytes.byteLength}
      from recent where n < ${LIMITS.perDay}
      returning id
    `));
    if (inserted.rows.length === 0) {
      await getStorage().remove(id).catch(() => {});
      return { error: "limit" };
    }
  } catch (err) {
    await getStorage().remove(id).catch(() => {});
    throw err;
  }
  return { id, kind: clean.kind };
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
    .where(and(
      lt(files.createdAt, cutoff),
      notExists(db.select({ id: solutions.id }).from(solutions).where(or(eq(solutions.imageId, files.id), eq(solutions.modelId, files.id)))),
    ))
    .limit(50);
  await deleteUploads(unused.map((f) => f.id));
}
