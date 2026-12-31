export type FileKind = "image" | "model";
export type SanitizedUpload = { bytes: Uint8Array; kind: FileKind; contentType: string };

export const MAX_IMAGE_SIDE = 8192;
export const MAX_IMAGE_PIXELS = 40_000_000;
// All textures of one model together: room for four 4096x4096 ones, about 320 MB once decoded.
export const MAX_MODEL_PIXELS = 80_000_000;
// All accessors (vertex and index lists) of one model once loaded. A 10 MB file holds at most 10 MB of plain
// data; the rest is headroom for shared, sparse and compressed data.
export const MAX_ACCESSOR_BYTES = 64 * 1024 * 1024;
// All frames of one animated picture together.
export const MAX_ANIMATION_PIXELS = 500_000_000;
export const MAX_MODEL_IMAGES = 256;
const MAX_GLTF_DEPTH = 64;

const COMPONENT_BYTES = new Map<unknown, number>([[5120, 1], [5121, 1], [5122, 2], [5123, 2], [5125, 4], [5126, 4]]);
const TYPE_SIZES = new Map<unknown, number>([["SCALAR", 1], ["VEC2", 2], ["VEC3", 3], ["VEC4", 4], ["MAT2", 4], ["MAT3", 9], ["MAT4", 16]]);

// The glTF extensions the viewer draws with. Others can hold free-form data: KHR_xmp_json_ld (creator, GPS),
// VRM (author, contact), EXT_structural_metadata.
const KEEP_GLTF_EXTENSION = /^(?:KHR|EXT)_(?:draco|lights|materials|mesh|meshopt|texture)_/;

const PNG_SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JFIF_SIG = [0x4a, 0x46, 0x49, 0x46, 0x00];
const KEEP_PNG = new Set(["IHDR", "PLTE", "tRNS", "sRGB", "gAMA", "cHRM", "IDAT", "IEND"]);
const KEEP_WEBP = new Set(["VP8 ", "VP8L", "VP8X", "ALPH", "ANIM", "ANMF"]);
const KEEP_WEBP_FRAME = new Set(["ALPH", "VP8 ", "VP8L"]);
const KEEP_JPEG = new Set([0xdb, 0xc4, 0xdd, 0xcc]);
const SOF_MARKERS = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);
const SAFE_BUFFER_DATA_URI = /^data:application\/(?:octet-stream|gltf-buffer);base64,([A-Za-z0-9+/=]*)$/;
const SAFE_IMAGE_DATA_URI = /^data:image\/(?:png|jpeg|webp);base64,([A-Za-z0-9+/=]*)$/;

const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let j = 0; j < 8; j++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  CRC_TABLE[i] = c >>> 0;
}

const startsWith = (b: Uint8Array, sig: number[], at = 0) =>
  at + sig.length <= b.byteLength && sig.every((v, i) => b[at + i] === v);

/** Filled in with the largest pixel count an image declares, so a model can add up its textures. */
type ImageSize = { pixels: number };

function validDims(w: number, h: number, size: ImageSize): boolean {
  size.pixels = Math.max(size.pixels, w * h);
  return w > 0 && h > 0 && w <= MAX_IMAGE_SIDE && h <= MAX_IMAGE_SIDE && w * h <= MAX_IMAGE_PIXELS;
}

function ascii4(b: Uint8Array, at: number): string {
  return String.fromCharCode(b[at], b[at + 1], b[at + 2], b[at + 3]);
}

function concatBytes(parts: Uint8Array[]): Uint8Array {
  let total = 0;
  for (const p of parts) total += p.byteLength;
  const out = new Uint8Array(total);
  let offset = 0;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.byteLength;
  }
  return out;
}

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.byteLength; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

/** Decides the file type from magic bytes, never from filename or browser headers. */
export function sniff(b: Uint8Array): { kind: FileKind; contentType: string } | null {
  if (startsWith(b, [0x89, 0x50, 0x4e, 0x47])) return { kind: "image", contentType: "image/png" };
  if (startsWith(b, [0xff, 0xd8, 0xff])) return { kind: "image", contentType: "image/jpeg" };
  if (startsWith(b, [0x52, 0x49, 0x46, 0x46]) && startsWith(b, [0x57, 0x45, 0x42, 0x50], 8)) {
    return { kind: "image", contentType: "image/webp" };
  }
  if (startsWith(b, [0x67, 0x6c, 0x54, 0x46])) return { kind: "model", contentType: "model/gltf-binary" };
  return null;
}

/** Strips APP1-APP15, COM, JFIF thumbnails, non-JFIF APP0, and trailing bytes after EOI. */
export function stripJpegMetadata(bytes: Uint8Array, image: ImageSize = { pixels: 0 }): Uint8Array | null {
  if (bytes.byteLength < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const out: Uint8Array[] = [new Uint8Array([0xff, 0xd8])];
  let pos = 2;
  let hasSof = false;
  let hasSos = false;

  while (pos < bytes.byteLength) {
    if (bytes[pos] !== 0xff) return null;
    while (pos < bytes.byteLength && bytes[pos] === 0xff) pos++;
    if (pos >= bytes.byteLength) return null;
    const marker = bytes[pos++];

    if (marker === 0xd9) {
      if (!hasSof || !hasSos) return null;
      out.push(new Uint8Array([0xff, 0xd9]));
      return concatBytes(out);
    }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    if (pos + 2 > bytes.byteLength) return null;

    const segLen = view.getUint16(pos, false);
    const segEnd = pos + segLen;
    if (segLen < 2 || segEnd > bytes.byteLength) return null;
    const payload = bytes.subarray(pos + 2, segEnd);

    if (marker === 0xe0) {
      if (segLen >= 16 && startsWith(payload, JFIF_SIG)) {
        const clean = new Uint8Array(18);
        clean[0] = 0xff;
        clean[1] = 0xe0;
        clean[2] = 0x00;
        clean[3] = 0x10;
        clean.set(payload.subarray(0, 12), 4);
        // Zero thumbnail width/height to strip embedded JFIF thumbnails.
        clean[16] = 0;
        clean[17] = 0;
        out.push(clean);
      }
    } else if (SOF_MARKERS.has(marker)) {
      if (segLen < 8) return null;
      const height = view.getUint16(pos + 3, false);
      const width = view.getUint16(pos + 5, false);
      if (!validDims(width, height, image)) return null;
      hasSof = true;
      out.push(new Uint8Array([0xff, marker]), bytes.subarray(pos, segEnd));
    } else if (KEEP_JPEG.has(marker)) {
      out.push(new Uint8Array([0xff, marker]), bytes.subarray(pos, segEnd));
    } else if (marker === 0xda) {
      hasSos = true;
      out.push(new Uint8Array([0xff, marker]), bytes.subarray(pos, segEnd));
      let scan = segEnd;
      let nextMarker = -1;
      while (scan < bytes.byteLength) {
        if (bytes[scan] !== 0xff) {
          scan++;
          continue;
        }
        const ffStart = scan;
        while (scan < bytes.byteLength && bytes[scan] === 0xff) scan++;
        if (scan >= bytes.byteLength) return null;
        const next = bytes[scan];
        if (next === 0x00 || (next >= 0xd0 && next <= 0xd7)) {
          scan++;
          continue;
        }
        nextMarker = ffStart;
        break;
      }
      if (nextMarker < 0) return null;
      out.push(bytes.subarray(segEnd, nextMarker));
      pos = nextMarker;
      continue;
    }
    pos = segEnd;
  }
  return null;
}

function sanitizePng(bytes: Uint8Array, image: ImageSize): Uint8Array | null {
  if (!startsWith(bytes, PNG_SIG)) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const out: Uint8Array[] = [bytes.subarray(0, 8)];
  let pos = 8;
  let first = true;
  let hasIdat = false;

  while (pos + 12 <= bytes.byteLength) {
    const len = view.getUint32(pos, false);
    if (len > 0x7fffffff || pos + 12 + len > bytes.byteLength) return null;
    const type = ascii4(bytes, pos + 4);
    if (!/^[A-Za-z]{4}$/.test(type)) return null;

    const storedCrc = view.getUint32(pos + 8 + len, false);
    if (crc32(bytes.subarray(pos + 4, pos + 8 + len)) !== storedCrc) return null;

    if (first) {
      if (type !== "IHDR" || len !== 13) return null;
      const width = view.getUint32(pos + 8, false);
      const height = view.getUint32(pos + 12, false);
      if (!validDims(width, height, image)) return null;
      // 16 bits per colour takes twice the memory to open.
      if (bytes[pos + 16] === 16 && width * height > MAX_IMAGE_PIXELS / 2) return null;
      first = false;
    }

    if (type === "IEND") {
      if (len !== 0 || !hasIdat) return null;
      out.push(bytes.subarray(pos, pos + 12));
      return concatBytes(out);
    }

    if (KEEP_PNG.has(type)) {
      if (type === "IDAT") hasIdat = true;
      out.push(bytes.subarray(pos, pos + 12 + len));
    }
    pos += 12 + len;
  }
  return null;
}

type Dims = { w: number; h: number };

function vp8lDims(b: Uint8Array): Dims | null {
  if (b.byteLength < 5 || b[0] !== 0x2f) return null;
  const bits = (b[1] | (b[2] << 8) | (b[3] << 16) | (b[4] << 24)) >>> 0;
  return { w: 1 + (bits & 0x3fff), h: 1 + ((bits >>> 14) & 0x3fff) };
}

function vp8Dims(b: Uint8Array): Dims | null {
  if (b.byteLength < 10 || (b[0] & 1) !== 0 || b[3] !== 0x9d || b[4] !== 0x01 || b[5] !== 0x2a) return null;
  return { w: (b[6] | (b[7] << 8)) & 0x3fff, h: (b[8] | (b[9] << 8)) & 0x3fff };
}

/**
 * Keeps only the picture itself in one animation frame (ANMF), which can carry its own EXIF and XMP chunks.
 * That picture must be the size the frame says it is.
 */
function sanitizeWebpFrame(frame: Uint8Array, w: number, h: number): Uint8Array | null {
  const view = new DataView(frame.buffer, frame.byteOffset, frame.byteLength);
  const parts = [frame.subarray(0, 16)];
  let pos = 16;
  let hasImage = false;
  while (pos < frame.byteLength) {
    if (pos + 8 > frame.byteLength) return null;
    const type = ascii4(frame, pos);
    const size = view.getUint32(pos + 4, true);
    const end = pos + 8 + size;
    if (end > frame.byteLength) return null;
    if (KEEP_WEBP_FRAME.has(type)) {
      parts.push(frame.subarray(pos, end), new Uint8Array(size & 1));
      if (type !== "ALPH") {
        const data = frame.subarray(pos + 8, end);
        const dims = type === "VP8L" ? vp8lDims(data) : vp8Dims(data);
        if (dims?.w !== w || dims.h !== h) return null;
        hasImage = true;
      }
    }
    pos = end + (size & 1);
  }
  return hasImage ? concatBytes(parts) : null;
}

function sanitizeWebp(bytes: Uint8Array, image: ImageSize): Uint8Array | null {
  if (bytes.byteLength < 20 || ascii4(bytes, 0) !== "RIFF" || ascii4(bytes, 8) !== "WEBP") return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const riffSize = view.getUint32(4, true);
  if (riffSize < 4 || riffSize + 8 > bytes.byteLength) return null;
  const limit = riffSize + 8;

  const chunks: Uint8Array[] = [];
  let pos = 12;
  let hasImage = false;
  let dimsOk = false;
  let animationPixels = 0;

  while (pos < limit) {
    if (pos + 8 > limit) return null;
    const type = ascii4(bytes, pos);
    const size = view.getUint32(pos + 4, true);
    const dataStart = pos + 8;
    const dataEnd = dataStart + size;
    const paddedEnd = dataEnd + (size & 1);
    if (dataEnd > limit || (paddedEnd > limit && dataEnd !== limit)) return null;

    if (KEEP_WEBP.has(type)) {
      const payload = bytes.subarray(dataStart, dataEnd);
      const outLen = 8 + size + (size & 1);
      let chunk: Uint8Array = new Uint8Array(outLen);
      chunk.set(bytes.subarray(pos, pos + 8), 0);
      chunk.set(payload, 8);

      if (type === "VP8X") {
        if (size !== 10) return null;
        // Clear ICCP (0x20), EXIF (0x08), and XMP (0x04) metadata flags.
        chunk[8] &= ~0x2c;
        const w = 1 + (payload[4] | (payload[5] << 8) | (payload[6] << 16));
        const h = 1 + (payload[7] | (payload[8] << 8) | (payload[9] << 16));
        if (!validDims(w, h, image)) return null;
        dimsOk = true;
      } else if (type === "VP8L") {
        const dims = vp8lDims(payload);
        if (!dims || !validDims(dims.w, dims.h, image)) return null;
        hasImage = true;
        dimsOk = true;
      } else if (type === "VP8 ") {
        const dims = vp8Dims(payload);
        if (!dims || !validDims(dims.w, dims.h, image)) return null;
        hasImage = true;
        dimsOk = true;
      } else if (type === "ANMF") {
        if (size < 16) return null;
        const w = 1 + (payload[6] | (payload[7] << 8) | (payload[8] << 16));
        const h = 1 + (payload[9] | (payload[10] << 8) | (payload[11] << 16));
        if (!validDims(w, h, image)) return null;
        animationPixels += w * h;
        if (animationPixels > MAX_ANIMATION_PIXELS) return null;
        const frame = sanitizeWebpFrame(payload, w, h);
        if (!frame) return null;
        // The rebuilt frame always has an even length, so it needs no padding.
        chunk = concatBytes([bytes.subarray(pos, pos + 8), frame]);
        new DataView(chunk.buffer).setUint32(4, frame.byteLength, true);
        hasImage = true;
        dimsOk = true;
      }
      chunks.push(chunk);
    }
    pos = paddedEnd;
  }

  if (!hasImage || !dimsOk) return null;
  let bodyLen = 4;
  for (const c of chunks) bodyLen += c.byteLength;
  const header = new Uint8Array(12);
  const hv = new DataView(header.buffer);
  header.set(bytes.subarray(0, 4), 0);
  hv.setUint32(4, bodyLen, true);
  header.set(bytes.subarray(8, 12), 8);
  return concatBytes([header, ...chunks]);
}

function decodeBase64(b64: string): Uint8Array | null {
  try {
    const raw = atob(b64);
    const out = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

function encodeBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.byteLength; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

/** Removes extras, extensions the viewer does not draw with, and names, from every object in the document. */
function stripGltfMetadata(value: unknown, index?: number): void {
  if (Array.isArray(value)) {
    value.forEach((item, i) => stripGltfMetadata(item, i));
    return;
  }
  if (!isPlainObject(value)) return;
  delete value.extras;
  if (typeof value.name === "string") {
    // three.js finds animated nodes and material variants by name, so list items get a neutral unique one.
    if (index === undefined) delete value.name;
    else value.name = `item_${index}`;
  }
  if (isPlainObject(value.extensions)) {
    for (const key of Object.keys(value.extensions)) {
      if (!KEEP_GLTF_EXTENSION.test(key)) delete value.extensions[key];
    }
  }
  for (const v of Object.values(value)) stripGltfMetadata(v);
}

function collectBufferViews(value: unknown, used: Set<unknown>): void {
  if (Array.isArray(value)) {
    for (const item of value) collectBufferViews(item, used);
  } else if (isPlainObject(value)) {
    if (value.bufferView !== undefined) used.add(value.bufferView);
    for (const v of Object.values(value)) collectBufferViews(v, used);
  }
}

/** Blanks the binary data that nothing in the document points to. Offsets stay the same. */
function blankUnusedBinary(doc: Record<string, unknown>, bin: Uint8Array): Uint8Array {
  const used = new Set<unknown>();
  collectBufferViews(doc, used);
  const usedRanges: [number, number][] = [];
  const views: unknown[] = Array.isArray(doc.bufferViews) ? doc.bufferViews : [];
  views.forEach((view, i) => {
    if (!used.has(i) || !isPlainObject(view)) return;
    // Meshopt compression keeps a second range, for the packed data, inside the view's extension.
    const ranges = [view, ...(isPlainObject(view.extensions) ? Object.values(view.extensions) : [])];
    for (const range of ranges) {
      if (!isPlainObject(range) || (range.buffer ?? 0) !== 0) continue;
      const start = range.byteOffset ?? 0;
      const length = range.byteLength;
      if (typeof start !== "number" || typeof length !== "number") continue;
      if (start < 0 || length <= 0 || start >= bin.byteLength) continue;
      usedRanges.push([start, start + length]);
    }
  });
  // Copy each byte once, however many views share it.
  const kept = new Uint8Array(bin.byteLength);
  let done = 0;
  for (const [start, end] of usedRanges.sort((a, b) => a[0] - b[0])) {
    const from = Math.max(start, done);
    if (end <= from) continue;
    kept.set(bin.subarray(from, end), from);
    done = end;
  }
  return kept;
}

/** The functions below call themselves once per level, so a file nested thousands deep would crash them. */
function isTooDeep(value: unknown, levelsLeft = MAX_GLTF_DEPTH): boolean {
  if (value === null || typeof value !== "object") return false;
  return levelsLeft === 0 || Object.values(value).some((v) => isTooDeep(v, levelsLeft - 1));
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}

function sanitizeGlb(bytes: Uint8Array): Uint8Array | null {
  if (bytes.byteLength < 20) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const magic = view.getUint32(0, true);
  const version = view.getUint32(4, true);
  const totalLen = view.getUint32(8, true);
  if (magic !== 0x46546c67 || version !== 2 || totalLen < 20 || totalLen > bytes.byteLength) return null;

  const jsonLen = view.getUint32(12, true);
  const jsonType = view.getUint32(16, true);
  if (jsonType !== 0x4e4f534a || 20 + jsonLen > totalLen) return null;

  let doc: unknown;
  try {
    doc = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(20, 20 + jsonLen)));
  } catch {
    return null;
  }
  if (isTooDeep(doc) || !isPlainObject(doc) || !isPlainObject(doc.asset) || typeof doc.asset.version !== "string") return null;

  let bin: Uint8Array | null = null;
  const binHeaderPos = 20 + jsonLen;
  if (binHeaderPos < totalLen) {
    if (binHeaderPos + 8 > totalLen) return null;
    const binLen = view.getUint32(binHeaderPos, true);
    const binType = view.getUint32(binHeaderPos + 4, true);
    if (binType !== 0x004e4942 || binHeaderPos + 8 + binLen > totalLen) return null;
    // Clone before sanitizing embedded images in place.
    bin = bytes.slice(binHeaderPos + 8, binHeaderPos + 8 + binLen);
  }

  stripGltfMetadata(doc);
  doc.asset = { version: doc.asset.version };
  for (const key of ["extensionsUsed", "extensionsRequired"]) {
    const names = doc[key];
    if (!Array.isArray(names)) continue;
    const kept = names.filter((name) => typeof name === "string" && KEEP_GLTF_EXTENSION.test(name));
    if (kept.length) doc[key] = kept;
    else delete doc[key];
  }

  if (doc.buffers !== undefined) {
    if (!Array.isArray(doc.buffers)) return null;
    for (const buf of doc.buffers) {
      if (!isPlainObject(buf)) return null;
      if (buf.uri !== undefined && (typeof buf.uri !== "string" || !SAFE_BUFFER_DATA_URI.test(buf.uri))) {
        return null;
      }
    }
  }

  const accessorBufferViews = new Set<number>();
  if (doc.accessors !== undefined) {
    if (!Array.isArray(doc.accessors)) return null;
    let accessorBytes = 0;
    for (const acc of doc.accessors) {
      if (!isPlainObject(acc)) return null;
      // The viewer allocates whatever `count` claims, even when no data in the file backs it.
      const itemBytes = (COMPONENT_BYTES.get(acc.componentType) ?? 0) * (TYPE_SIZES.get(acc.type) ?? 0);
      if (!itemBytes || typeof acc.count !== "number" || !Number.isInteger(acc.count) || acc.count < 0) return null;
      accessorBytes += acc.count * itemBytes;
      if (accessorBytes > MAX_ACCESSOR_BYTES) return null;
      if (typeof acc.bufferView === "number") accessorBufferViews.add(acc.bufferView);
      if (isPlainObject(acc.sparse)) {
        if (isPlainObject(acc.sparse.indices) && typeof acc.sparse.indices.bufferView === "number") {
          accessorBufferViews.add(acc.sparse.indices.bufferView);
        }
        if (isPlainObject(acc.sparse.values) && typeof acc.sparse.values.bufferView === "number") {
          accessorBufferViews.add(acc.sparse.values.bufferView);
        }
      }
    }
  }

  if (doc.images !== undefined) {
    if (!Array.isArray(doc.images) || doc.images.length > MAX_MODEL_IMAGES) return null;
    const imageRanges: [number, number][] = [];
    const sanitizedViews = new Map<number, { contentType: string; pixels: number }>();
    let modelPixels = 0;
    for (const img of doc.images) {
      if (!isPlainObject(img)) return null;
      const size: ImageSize = { pixels: 0 };
      if (img.uri !== undefined) {
        if (typeof img.uri !== "string") return null;
        const match = SAFE_IMAGE_DATA_URI.exec(img.uri);
        if (!match) return null;
        const decoded = decodeBase64(match[1]);
        if (!decoded) return null;
        const clean = sanitizeUpload(decoded, size);
        if (!clean || clean.kind !== "image") return null;
        img.uri = `data:${clean.contentType};base64,${encodeBase64(clean.bytes)}`;
        img.mimeType = clean.contentType;
      } else if (img.bufferView !== undefined) {
        if (
          typeof img.bufferView !== "number" ||
          !Number.isInteger(img.bufferView) ||
          !Array.isArray(doc.bufferViews) ||
          !bin
        ) {
          return null;
        }
        const idx = img.bufferView;
        const already = sanitizedViews.get(idx);
        if (already) {
          img.mimeType = already.contentType;
          // Each entry is decoded separately by the viewer, even when the bytes are shared.
          modelPixels += already.pixels;
          if (modelPixels > MAX_MODEL_PIXELS) return null;
          continue;
        }
        const bv = doc.bufferViews[idx];
        if (!isPlainObject(bv) || (bv.buffer !== undefined && bv.buffer !== 0)) return null;
        if (accessorBufferViews.has(idx)) return null;
        const byteOffset = bv.byteOffset ?? 0;
        const byteLength = bv.byteLength;
        if (
          typeof byteOffset !== "number" ||
          typeof byteLength !== "number" ||
          !Number.isInteger(byteOffset) ||
          !Number.isInteger(byteLength) ||
          byteOffset < 0 ||
          byteLength <= 0 ||
          byteOffset + byteLength > bin.byteLength
        ) {
          return null;
        }
        // Cleaning rewrites the bytes in place, so two pictures may not share any.
        const end = byteOffset + byteLength;
        if (imageRanges.some(([a, b]) => byteOffset < b && a < end)) return null;
        imageRanges.push([byteOffset, end]);
        const clean = sanitizeUpload(bin.subarray(byteOffset, end), size);
        if (!clean || clean.kind !== "image" || clean.bytes.byteLength > byteLength) return null;
        bin.set(clean.bytes, byteOffset);
        bin.fill(0, byteOffset + clean.bytes.byteLength, byteOffset + byteLength);
        bv.byteLength = clean.bytes.byteLength;
        img.mimeType = clean.contentType;
        sanitizedViews.set(idx, { contentType: clean.contentType, pixels: size.pixels });
      } else {
        return null;
      }
      modelPixels += size.pixels;
      if (modelPixels > MAX_MODEL_PIXELS) return null;
    }
  }

  if (bin) bin = blankUnusedBinary(doc, bin);

  const jsonBytes = new TextEncoder().encode(JSON.stringify(doc));
  const jsonPad = (4 - (jsonBytes.byteLength % 4)) % 4;
  const paddedJsonLen = jsonBytes.byteLength + jsonPad;
  const binPad = bin ? (4 - (bin.byteLength % 4)) % 4 : 0;
  const paddedBinLen = bin ? bin.byteLength + binPad : 0;
  const outLen = 12 + 8 + paddedJsonLen + (bin ? 8 + paddedBinLen : 0);

  const out = new Uint8Array(outLen);
  const ov = new DataView(out.buffer);
  ov.setUint32(0, 0x46546c67, true);
  ov.setUint32(4, 2, true);
  ov.setUint32(8, outLen, true);
  ov.setUint32(12, paddedJsonLen, true);
  ov.setUint32(16, 0x4e4f534a, true);
  out.set(jsonBytes, 20);
  out.fill(0x20, 20 + jsonBytes.byteLength, 20 + paddedJsonLen);

  if (bin) {
    const pos = 20 + paddedJsonLen;
    ov.setUint32(pos, paddedBinLen, true);
    ov.setUint32(pos + 4, 0x004e4942, true);
    out.set(bin, pos + 8);
  }
  return out;
}

/** Validates type/dimensions and strips embedded metadata from JPEG, PNG, WebP, and GLB uploads. */
export function sanitizeUpload(bytes: Uint8Array, image: ImageSize = { pixels: 0 }): SanitizedUpload | null {
  const detected = sniff(bytes);
  if (!detected) return null;
  let clean: Uint8Array | null = null;
  if (detected.contentType === "image/jpeg") clean = stripJpegMetadata(bytes, image);
  else if (detected.contentType === "image/png") clean = sanitizePng(bytes, image);
  else if (detected.contentType === "image/webp") clean = sanitizeWebp(bytes, image);
  else if (detected.contentType === "model/gltf-binary") clean = sanitizeGlb(bytes);
  return clean ? { bytes: clean, kind: detected.kind, contentType: detected.contentType } : null;
}
