import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { MAX_ACCESSOR_BYTES, MAX_IMAGE_SIDE, sanitizeUpload, stripJpegMetadata } from "../lib/sanitize-file.ts";

const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let j = 0; j < 8; j++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  CRC_TABLE[i] = c >>> 0;
}

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (const byte of bytes) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function concat(...parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((sum, p) => sum + p.byteLength, 0));
  let offset = 0;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.byteLength;
  }
  return out;
}

function u16be(n: number): Uint8Array {
  return new Uint8Array([(n >>> 8) & 0xff, n & 0xff]);
}

function u32be(n: number): Uint8Array {
  return new Uint8Array([(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff]);
}

function u32le(n: number): Uint8Array {
  return new Uint8Array([n & 0xff, (n >>> 8) & 0xff, (n >>> 16) & 0xff, (n >>> 24) & 0xff]);
}

function ascii(text: string): Uint8Array {
  return new TextEncoder().encode(text);
}

function containsAscii(bytes: Uint8Array, needle: string): boolean {
  const text = new TextDecoder("latin1").decode(bytes);
  return text.includes(needle);
}

function jpegSegment(marker: number, payload: Uint8Array): Uint8Array {
  return concat(new Uint8Array([0xff, marker]), u16be(payload.byteLength + 2), payload);
}

function makeJpeg({ width = 16, height = 16, extra = [] as Uint8Array[], multiScan = false, trailing = new Uint8Array() as Uint8Array } = {}) {
  const jfif = concat(ascii("JFIF\0"), new Uint8Array([1, 1, 0, 0, 1, 0, 1, 1, 1, 9, 8, 7]));
  const sof = concat(new Uint8Array([8]), u16be(height), u16be(width), new Uint8Array([1, 1, 0x11, 0]));
  const dqt = new Uint8Array(65);
  const dht = new Uint8Array([0, ...new Uint8Array(16), 0]);
  const sos = new Uint8Array([1, 1, 0, 0, 63, 0]);
  const entropy = new Uint8Array([0x12, 0xff, 0x00, 0xff, 0xd0, 0x34]);
  const scans = multiScan
    ? [jpegSegment(0xda, sos), entropy, jpegSegment(0xda, sos), new Uint8Array([0x56, 0x78])]
    : [jpegSegment(0xda, sos), entropy];
  return concat(
    new Uint8Array([0xff, 0xd8]),
    jpegSegment(0xe0, jfif),
    ...extra,
    jpegSegment(0xdb, dqt),
    jpegSegment(0xc4, dht),
    jpegSegment(0xc0, sof),
    ...scans,
    new Uint8Array([0xff, 0xd9]),
    trailing,
  );
}

function pngChunk(type: string, data: Uint8Array): Uint8Array {
  const body = concat(ascii(type), data);
  return concat(u32be(data.byteLength), body, u32be(crc32(body)));
}

function makePng({ width = 16, height = 16, extra = [] as Uint8Array[], trailing = new Uint8Array() as Uint8Array } = {}) {
  const ihdr = concat(u32be(width), u32be(height), new Uint8Array([8, 2, 0, 0, 0]));
  return concat(
    new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", ihdr),
    ...extra,
    pngChunk("IDAT", new Uint8Array([0x78, 0x9c, 0x63, 0x00, 0x00, 0x00, 0x01, 0x00, 0x01])),
    pngChunk("IEND", new Uint8Array()),
    trailing,
  );
}

function webpChunk(type: string, data: Uint8Array): Uint8Array {
  const pad = data.byteLength & 1 ? new Uint8Array([0]) : new Uint8Array();
  return concat(ascii(type), u32le(data.byteLength), data, pad);
}

function makeWebp(chunks: Uint8Array[], trailing: Uint8Array = new Uint8Array()) {
  const body = concat(ascii("WEBP"), ...chunks);
  return concat(ascii("RIFF"), u32le(body.byteLength), body, trailing);
}

function makeGlb(doc: Record<string, unknown>, bin?: Uint8Array, extraChunks: Uint8Array[] = [], trailing: Uint8Array = new Uint8Array()) {
  const rawJson = ascii(JSON.stringify(doc));
  const jsonPad = (4 - (rawJson.byteLength % 4)) % 4;
  const jsonChunk = concat(u32le(rawJson.byteLength + jsonPad), u32le(0x4e4f534a), rawJson, new Uint8Array(jsonPad).fill(0x20));
  const chunks = [jsonChunk];
  if (bin) {
    const binPad = (4 - (bin.byteLength % 4)) % 4;
    chunks.push(concat(u32le(bin.byteLength + binPad), u32le(0x004e4942), bin, new Uint8Array(binPad)));
  }
  chunks.push(...extraChunks);
  const totalLen = 12 + chunks.reduce((sum, c) => sum + c.byteLength, 0);
  return concat(u32le(0x46546c67), u32le(2), u32le(totalLen), ...chunks, trailing);
}

function readGlb(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const jsonLen = view.getUint32(12, true);
  const doc = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + jsonLen)));
  const binStart = 20 + jsonLen;
  const bin = binStart < bytes.byteLength
    ? bytes.subarray(binStart + 8, binStart + 8 + view.getUint32(binStart, true))
    : null;
  return { doc, bin, totalLen: view.getUint32(8, true) };
}

test("stripJpegMetadata drops APP1-APP15, COM, JFIF thumbnail, non-JFIF APP0, and trailing bytes", () => {
  const dirty = makeJpeg({
    multiScan: true,
    extra: [
      jpegSegment(0xe0, ascii("JFXX\0secret")),
      jpegSegment(0xe1, ascii("Exif\0\0GPS_LAT_13.75")),
      jpegSegment(0xe2, ascii("ICC_PROFILE_SECRET")),
      jpegSegment(0xed, ascii("Photoshop 3.0\0IPTC")),
      jpegSegment(0xef, ascii("APP15_DATA")),
      jpegSegment(0xfe, ascii("camera comment")),
    ],
    trailing: ascii("TRAILING_JUNK"),
  });

  const clean = stripJpegMetadata(dirty);
  assert.ok(clean);
  for (const needle of ["JFXX", "Exif", "GPS_LAT", "ICC_PROFILE", "Photoshop", "APP15_DATA", "camera comment", "TRAILING_JUNK"]) {
    assert.equal(containsAscii(clean, needle), false, `expected ${needle} to be stripped`);
  }
  assert.equal(clean[clean.byteLength - 2], 0xff);
  assert.equal(clean[clean.byteLength - 1], 0xd9);
  // JFIF thumbnail dimensions are zeroed and extra bytes trimmed to 14-byte payload (len=16).
  assert.equal(clean[4], 0x00);
  assert.equal(clean[5], 0x10);
  assert.equal(clean[18], 0);
  assert.equal(clean[19], 0);
  // Entropy stuffing and restart marker survive intact.
  assert.ok(stripJpegMetadata(clean));
  const res = sanitizeUpload(dirty);
  assert.equal(res?.contentType, "image/jpeg");
});

test("sanitizeUpload strips metadata chunks and trailing bytes from PNG", () => {
  const dirty = makePng({
    extra: [
      pngChunk("eXIf", ascii("GPS_PNG")),
      pngChunk("tEXt", ascii("Author\0Secret")),
      pngChunk("zTXt", ascii("Raw\0compressed")),
      pngChunk("iTXt", ascii("XML\0\0\0\0xmp")),
      pngChunk("tIME", new Uint8Array([0x07, 0xea, 12, 1, 0, 0, 0])),
      pngChunk("pHYs", new Uint8Array(9)),
      pngChunk("iCCP", ascii("icc\0\0data")),
    ],
    trailing: ascii("PNG_TRAILING"),
  });

  const res = sanitizeUpload(dirty);
  assert.ok(res);
  assert.equal(res.contentType, "image/png");
  for (const needle of ["eXIf", "GPS_PNG", "tEXt", "Author", "zTXt", "iTXt", "tIME", "pHYs", "iCCP", "PNG_TRAILING"]) {
    assert.equal(containsAscii(res.bytes, needle), false, `expected ${needle} to be stripped`);
  }
  assert.equal(containsAscii(res.bytes, "IHDR"), true);
  assert.equal(containsAscii(res.bytes, "IDAT"), true);
  assert.equal(containsAscii(res.bytes, "IEND"), true);
  assert.ok(sanitizeUpload(res.bytes));
});

test("sanitizeUpload rejects PNG with bad CRC", () => {
  const dirty = makePng();
  dirty[dirty.byteLength - 1] ^= 0xff;
  assert.equal(sanitizeUpload(dirty), null);
});

test("sanitizeUpload strips EXIF/XMP/ICCP chunks and VP8X flags from WebP", () => {
  const vp8x = new Uint8Array([0x3e, 0, 0, 0, 15, 0, 0, 15, 0, 0]);
  const vp8l = new Uint8Array([0x2f, 0x0f, 0x00, 0x04, 0x00, 0x00]);
  const dirty = makeWebp([
    webpChunk("VP8X", vp8x),
    webpChunk("VP8L", vp8l),
    webpChunk("EXIF", ascii("WEBP_EXIF")),
    webpChunk("XMP ", ascii("WEBP_XMP")),
    webpChunk("ICCP", ascii("WEBP_ICC")),
    webpChunk("JUNK", ascii("ODD")),
  ], ascii("WEBP_TRAILING"));

  const res = sanitizeUpload(dirty);
  assert.ok(res);
  assert.equal(res.contentType, "image/webp");
  for (const needle of ["EXIF", "WEBP_EXIF", "XMP ", "WEBP_XMP", "ICCP", "WEBP_ICC", "JUNK", "WEBP_TRAILING"]) {
    assert.equal(containsAscii(res.bytes, needle), false, `expected ${needle} to be stripped`);
  }
  const view = new DataView(res.bytes.buffer, res.bytes.byteOffset, res.bytes.byteLength);
  assert.equal(view.getUint32(4, true), res.bytes.byteLength - 8);
  // VP8X flags keep Alpha (0x10) and Animation (0x02), clear ICCP (0x20), EXIF (0x08), XMP (0x04).
  assert.equal(res.bytes[20], 0x12);
  assert.ok(sanitizeUpload(res.bytes));
});

test("sanitizeUpload strips metadata hidden inside animated WebP frames", () => {
  const vp8x = new Uint8Array([0x02, 0, 0, 0, 15, 0, 0, 15, 0, 0]);
  const vp8l = webpChunk("VP8L", new Uint8Array([0x2f, 0x0f, 0xc0, 0x03, 0x00, 0x00, 0x07]));
  const vp8 = webpChunk("VP8 ", new Uint8Array([0, 0, 0, 0x9d, 0x01, 0x2a, 16, 0, 16, 0]));
  const alpha = webpChunk("ALPH", new Uint8Array([0, 1, 2]));
  const frameHeader = new Uint8Array([0, 0, 0, 0, 0, 0, 15, 0, 0, 15, 0, 0, 100, 0, 0, 0]);
  const animated = (...frames: Uint8Array[][]) => makeWebp([
    webpChunk("VP8X", vp8x),
    webpChunk("ANIM", new Uint8Array(6)),
    ...frames.map((parts) => webpChunk("ANMF", concat(frameHeader, ...parts))),
  ]);

  const res = sanitizeUpload(animated(
    [webpChunk("JUNK", ascii("FRAME_JUNK!")), vp8l, webpChunk("EXIF", ascii("FRAME_GPS"))],
    [alpha, vp8, webpChunk("XMP ", ascii("FRAME_CREATOR"))],
  ));
  assert.ok(res);
  // Same bytes as a file that never had the metadata, so every size field is right too.
  assert.deepEqual(res.bytes, animated([vp8l], [alpha, vp8]));
  assert.deepEqual(sanitizeUpload(res.bytes)?.bytes, res.bytes);

  assert.equal(sanitizeUpload(animated([webpChunk("EXIF", ascii("FRAME_GPS"))])), null, "frame without a picture");
  assert.equal(sanitizeUpload(animated([vp8l, concat(ascii("EXIF"), u32le(9999))])), null, "chunk longer than its frame");
  const huge = webpChunk("VP8L", new Uint8Array([0x2f, 0xff, 0xff, 0xff, 0x0f, 0x00, 0x07]));
  assert.equal(sanitizeUpload(animated([huge])), null, "picture bigger than its frame");
});

test("sanitizeUpload accepts real sample GLB models and strips asset.generator", () => {
  for (const name of ["busstop.glb", "farm.glb", "shore.glb"]) {
    const raw = new Uint8Array(readFileSync(path.join(process.cwd(), "public", "samples", name)));
    const res = sanitizeUpload(raw);
    assert.ok(res, `${name} should sanitize cleanly`);
    assert.equal(res.kind, "model");
    assert.equal(res.contentType, "model/gltf-binary");
    const parsed = readGlb(res.bytes);
    assert.equal(parsed.totalLen, res.bytes.byteLength);
    assert.equal(parsed.doc.asset.generator, undefined);
    assert.equal(parsed.doc.asset.copyright, undefined);
    const before = readGlb(raw);
    for (const key of ["nodes", "meshes", "materials", "accessors", "bufferViews"]) {
      assert.deepEqual(parsed.doc[key], before.doc[key], `${name} ${key} should be unchanged`);
    }
    assert.deepEqual(parsed.bin, before.bin, `${name} vertex data should be unchanged`);
  }
});

test("sanitizeUpload strips GLB extras, generator, copyright, extra chunks, and embedded image metadata", () => {
  const dirtyJpeg = makeJpeg({ extra: [jpegSegment(0xe1, ascii("Exif\0\0GLB_GPS"))] });
  const dirtyPng = makePng({ extra: [pngChunk("tEXt", ascii("Author\0DataUri"))] });
  const dataUri = `data:image/png;base64,${Buffer.from(dirtyPng).toString("base64")}`;
  const doc = {
    asset: { version: "2.0", generator: "Blender 4.2", copyright: "Private User", extras: { path: "/Users/me" } },
    nodes: [{ name: "box", extras: { secret: true } }],
    bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: dirtyJpeg.byteLength }],
    buffers: [{ byteLength: dirtyJpeg.byteLength }],
    images: [{ bufferView: 0, mimeType: "image/jpeg" }, { uri: dataUri }],
  };
  const extraChunk = concat(u32le(4), u32le(0x58585858), ascii("META"));
  const glb = makeGlb(doc, dirtyJpeg, [extraChunk], ascii("GLB_TRAIL"));

  const res = sanitizeUpload(glb);
  assert.ok(res);
  assert.equal(containsAscii(res.bytes, "Blender"), false);
  assert.equal(containsAscii(res.bytes, "Private User"), false);
  assert.equal(containsAscii(res.bytes, "Users/me"), false);
  assert.equal(containsAscii(res.bytes, "GLB_GPS"), false);
  assert.equal(containsAscii(res.bytes, "GLB_TRAIL"), false);
  assert.equal(containsAscii(res.bytes, "META"), false);

  const parsed = readGlb(res.bytes);
  assert.equal(parsed.totalLen, res.bytes.byteLength);
  assert.equal(parsed.doc.nodes[0].extras, undefined);
  assert.ok(parsed.bin);
  const embeddedImg = parsed.bin.subarray(0, parsed.doc.bufferViews[0].byteLength);
  assert.equal(containsAscii(embeddedImg, "GLB_GPS"), false);
  assert.ok(parsed.doc.bufferViews[0].byteLength < dirtyJpeg.byteLength);
  // Zero-filled slack after trimmed embedded image.
  assert.ok(parsed.bin.subarray(parsed.doc.bufferViews[0].byteLength).every((b) => b === 0));
  const cleanedUriB64 = String(parsed.doc.images[1].uri).split(",")[1];
  const cleanedUriBytes = new Uint8Array(Buffer.from(cleanedUriB64, "base64"));
  assert.equal(containsAscii(cleanedUriBytes, "DataUri"), false);
  assert.equal(containsAscii(cleanedUriBytes, "Author"), false);
});

test("sanitizeUpload strips GLB metadata extensions, names and unknown asset fields", () => {
  const xmp = { KHR_xmp_json_ld: { packet: 0 } };
  const res = sanitizeUpload(makeGlb({
    asset: { version: "2.0", author: "SECRET_ASSET", extensions: xmp },
    extensionsUsed: ["KHR_xmp_json_ld", "KHR_materials_unlit", "KHR_materials_variants", "VRM"],
    extensionsRequired: ["KHR_xmp_json_ld"],
    extensions: {
      KHR_xmp_json_ld: { packets: [{ "dc:creator": "SECRET_CREATOR", "exif:GPSLatitude": "SECRET_GPS" }] },
      KHR_materials_variants: { variants: [{ name: "SECRET_VARIANT_A" }, { name: "SECRET_VARIANT_B" }] },
      VRM: { meta: { author: "SECRET_AUTHOR" } },
    },
    scenes: [{ name: "SECRET_SCENE", nodes: [0, 1] }],
    nodes: [{ name: "SECRET_NODE", mesh: 0, extensions: xmp }, { name: "SECRET_NODE" }],
    meshes: [{ name: "SECRET_MESH", primitives: [{ attributes: {}, material: 0 }], extensions: xmp }],
    materials: [{ name: "SECRET_MATERIAL", extensions: { KHR_materials_unlit: {}, ...xmp } }],
  }));
  assert.ok(res);
  assert.equal(containsAscii(res.bytes, "SECRET"), false);
  assert.equal(containsAscii(res.bytes, "xmp"), false);

  const { doc } = readGlb(res.bytes);
  assert.deepEqual(doc.asset, { version: "2.0" });
  assert.deepEqual(doc.extensionsUsed, ["KHR_materials_unlit", "KHR_materials_variants"]);
  assert.equal(doc.extensionsRequired, undefined);
  assert.deepEqual(doc.materials[0].extensions, { KHR_materials_unlit: {} });
  assert.equal(doc.nodes[0].mesh, 0);
  // The viewer looks these up by name, so they must stay named and different from each other.
  assert.notEqual(doc.nodes[0].name, doc.nodes[1].name);
  const [a, b] = doc.extensions.KHR_materials_variants.variants;
  assert.ok(a.name && b.name && a.name !== b.name);
});

test("sanitizeUpload blanks GLB binary data that nothing uses and keeps the rest in place", () => {
  const bin = ascii("GAP_VERTEX_DATA!UNUSED_VIEWSPACKED_MESH_TAIL");
  const res = sanitizeUpload(makeGlb({
    asset: { version: "2.0" },
    buffers: [{ byteLength: bin.byteLength }, { byteLength: 12 }],
    bufferViews: [
      { buffer: 0, byteOffset: 4, byteLength: 12 },
      { buffer: 0, byteOffset: 16, byteLength: 12 },
      { buffer: 1, byteLength: 12, extensions: { EXT_meshopt_compression: { buffer: 0, byteOffset: 28, byteLength: 12 } } },
    ],
    accessors: [0, 2].map((bufferView) => ({ bufferView, componentType: 5126, type: "VEC3", count: 1 })),
  }, bin));
  assert.ok(res);
  const text = new TextDecoder().decode(readGlb(res.bytes).bin!);
  assert.equal(text, "\0".repeat(4) + "VERTEX_DATA!" + "\0".repeat(12) + "PACKED_MESH_" + "\0".repeat(4));
});

test("sanitizeUpload rejects unsafe GLB URIs, dimension bombs, corrupt headers, and fake magic bytes", () => {
  const externalBuffer = makeGlb({ asset: { version: "2.0" }, buffers: [{ uri: "https://evil.example/a.bin", byteLength: 4 }] });
  const externalImage = makeGlb({ asset: { version: "2.0" }, images: [{ uri: "file:///etc/passwd" }] });
  const hugeJpeg = makeJpeg({ width: MAX_IMAGE_SIDE + 1, height: 16 });
  const hugePng = makePng({ width: 8000, height: 6000 });
  const fakePng = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  const badVp8 = makeWebp([webpChunk("VP8 ", new Uint8Array([1, 0, 0, 0, 0, 0, 0, 0, 0, 0]))]);
  assert.equal(sanitizeUpload(externalBuffer), null);
  assert.equal(sanitizeUpload(externalImage), null);
  assert.equal(sanitizeUpload(hugeJpeg), null);
  assert.equal(sanitizeUpload(hugePng), null);
  assert.equal(sanitizeUpload(fakePng), null);
  assert.equal(sanitizeUpload(badVp8), null);
  assert.equal(sanitizeUpload(ascii("not a file")), null);
});

test("sanitizeUpload rejects GLBs whose accessors claim more data than a real file could hold", () => {
  const asset = { version: "2.0" };
  const vec3 = { componentType: 5126, type: "VEC3" };
  const sparse = { count: 1, indices: { bufferView: 0, componentType: 5123 }, values: { bufferView: 0 } };
  const model = (accessors: unknown) => sanitizeUpload(makeGlb({ asset, accessors }));
  const most = Math.floor(MAX_ACCESSOR_BYTES / 12);

  assert.ok(model([{ ...vec3, count: most }]));
  assert.equal(model([{ ...vec3, count: 500_000_000 }]), null, "no bufferView");
  assert.equal(model([{ ...vec3, count: 500_000_000, sparse }]), null, "sparse");
  assert.equal(model([{ ...vec3, count: 500_000_000, bufferView: 0 }]), null, "with bufferView");
  assert.equal(model([{ ...vec3, count: most }, { ...vec3, count: most }]), null, "total across accessors");
  // The viewer looks accessors up by index, so an object or a text count would work there too.
  assert.equal(model({ 0: { ...vec3, count: 500_000_000 } }), null, "object instead of list");
  assert.equal(model([{ ...vec3, count: "500000000" }]), null, "count as text");
});

test("sanitizeUpload caps the total texture pixels of a GLB, counting reused image data", () => {
  const png = makePng({ width: 6000, height: 6000 });
  const uri = `data:image/png;base64,${Buffer.from(png).toString("base64")}`;
  const model = (images: unknown[]) => sanitizeUpload(makeGlb({
    asset: { version: "2.0" },
    buffers: [{ byteLength: png.byteLength }],
    bufferViews: [{ buffer: 0, byteLength: png.byteLength }],
    images,
  }, png));
  assert.ok(model([{ bufferView: 0 }, { uri }]));
  assert.equal(model([{ uri }, { uri }, { uri }]), null);
  assert.equal(model([{ bufferView: 0 }, { bufferView: 0 }, { bufferView: 0 }]), null);
});

test("sanitizeUpload refuses GLB files built to use up the server", () => {
  const nested = JSON.parse("[".repeat(500) + "]".repeat(500));
  assert.equal(sanitizeUpload(makeGlb({ asset: { version: "2.0" }, scenes: nested })), null, "nested too deep");

  const png = makePng();
  const shared = (count: number, step: number) => makeGlb({
    asset: { version: "2.0" },
    buffers: [{ byteLength: png.byteLength * 2 }],
    bufferViews: Array.from({ length: count }, (_, i) => ({ buffer: 0, byteOffset: i * step, byteLength: png.byteLength })),
    images: Array.from({ length: count }, (_, i) => ({ bufferView: i })),
  }, concat(png, png));
  assert.ok(sanitizeUpload(shared(2, png.byteLength)), "two separate pictures");
  assert.equal(sanitizeUpload(shared(2, 0)), null, "two entries over the same bytes");
  assert.equal(sanitizeUpload(shared(1000, 0)), null, "too many pictures");
});

test("sanitizeUpload stays fast when many GLB views cover the same bytes", () => {
  const bin = new Uint8Array(2_000_000).fill(7);
  const views = 20_000;
  const started = performance.now();
  const res = sanitizeUpload(makeGlb({
    asset: { version: "2.0" },
    buffers: [{ byteLength: bin.byteLength }],
    bufferViews: Array.from({ length: views }, () => ({ buffer: 0, byteLength: bin.byteLength })),
    accessors: Array.from({ length: views }, (_, bufferView) => ({ bufferView, componentType: 5121, type: "SCALAR", count: 1 })),
  }, bin));
  assert.ok(res);
  assert.deepEqual(readGlb(res.bytes).bin, bin);
  assert.ok(performance.now() - started < 2000);
});
