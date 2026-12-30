import { getCloudflareContext } from "@opennextjs/cloudflare";
import { EXAMPLE_FILES } from "@/lib/sample-files";
import { readUploadStream } from "@/lib/files";

const CACHE_CONTROL = "public, max-age=3600";

function edgeCache(): Cache | null {
  const cachesApi = (globalThis as { caches?: { default?: Cache } }).caches;
  return cachesApi?.default ?? null;
}

function waitUntil(promise: Promise<unknown>) {
  try {
    getCloudflareContext().ctx.waitUntil(promise);
  } catch {
    void promise.catch(() => {});
  }
}

/** Serves one uploaded picture or 3D model directly from storage with edge caching. Removed files disappear within an hour. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sample = EXAMPLE_FILES.find((f) => f.id === id);
  if (sample) {
    return new Response(null, {
      status: 308,
      headers: {
        Location: new URL(`/samples/${sample.name}.glb`, request.url).toString(),
        "Cache-Control": "public, max-age=86400",
      },
    });
  }
  if (!/^[a-z0-9]{32}$/.test(id)) return new Response("Not found", { status: 404 });

  const ifNoneMatch = request.headers.get("if-none-match");
  const cache = edgeCache();
  const cacheKey = cache ? new Request(new URL(`/files/${id}`, request.url).toString(), { method: "GET" }) : null;
  if (cache && cacheKey) {
    const hit = await cache.match(cacheKey).catch(() => undefined);
    if (hit) {
      const etag = hit.headers.get("etag");
      if (ifNoneMatch && etag && ifNoneMatch === etag) {
        return new Response(null, { status: 304, headers: { ETag: etag, "Cache-Control": CACHE_CONTROL } });
      }
      return hit;
    }
  }

  const file = await readUploadStream(id);
  if (!file) return new Response("Not found", { status: 404 });

  if (ifNoneMatch && file.etag && ifNoneMatch === file.etag) {
    if (file.body instanceof ReadableStream) await file.body.cancel().catch(() => {});
    return new Response(null, { status: 304, headers: { ETag: file.etag, "Cache-Control": CACHE_CONTROL } });
  }

  const headers: Record<string, string> = {
    "Content-Type": file.contentType,
    "Cache-Control": CACHE_CONTROL,
    // The browser must treat the file as the type we checked, never guess.
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; sandbox",
  };
  if (file.size > 0) headers["Content-Length"] = String(file.size);
  if (file.etag) headers.ETag = file.etag;

  const body: BodyInit = file.body instanceof Uint8Array ? new Blob([file.body as BlobPart]) : file.body;
  const response = new Response(body, { headers });
  if (cache && cacheKey) {
    waitUntil(cache.put(cacheKey, response.clone()).catch(() => {}));
  }
  return response;
}
