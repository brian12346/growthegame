// Removes metadata (EXIF, XMP, IPTC, comments) from JPEG and WebP files
// without re-encoding them. Phone photos often carry the GPS position they
// were taken at; court photos are public, so we never store that.
//
// The browser already redraws photos before upload, which drops metadata, but
// the server can't trust the browser, so uploads go through this too.

export type ImageType = "image/jpeg" | "image/webp";

/** The real type of the file from its first bytes, or null. */
export function sniffImageType(b: Uint8Array): ImageType | null {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length > 12 && ascii(b, 0, 4) === "RIFF" && ascii(b, 8, 4) === "WEBP") return "image/webp";
  return null;
}

/** A copy of the image with its metadata removed. Throws if the file is malformed. */
export function stripImageMetadata(b: Uint8Array): { type: ImageType; bytes: Uint8Array } {
  const type = sniffImageType(b);
  if (type === "image/jpeg") return { type, bytes: stripJpeg(b) };
  if (type === "image/webp") return { type, bytes: stripWebp(b) };
  throw new Error("Not a JPEG or WebP image");
}

function ascii(b: Uint8Array, at: number, len: number): string {
  return String.fromCharCode(...b.subarray(at, at + len));
}

// --------------------------------------------------------------------- JPEG

// Kept: APP0 (JFIF), APP2 only for ICC color profiles, APP14 (Adobe color
// transform). Dropped: APP1 (EXIF, XMP), every other APPn (IPTC, maker data),
// and COM comments.
function keepJpegSegment(marker: number, data: Uint8Array): boolean {
  if (marker === 0xfe) return false; // COM
  if (marker < 0xe0 || marker > 0xef) return true; // not APPn
  if (marker === 0xe0 || marker === 0xee) return true;
  if (marker === 0xe2) return ascii(data, 0, 12) === "ICC_PROFILE\0";
  return false;
}

function stripJpeg(b: Uint8Array): Uint8Array {
  const out: Uint8Array[] = [b.subarray(0, 2)];
  let i = 2;
  while (i < b.length) {
    if (b[i] !== 0xff) throw new Error("Bad JPEG segment");
    const marker = b[i + 1];
    if (marker === 0xff) {
      i += 1; // fill byte
      continue;
    }
    // Markers with no length.
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      out.push(b.subarray(i, i + 2));
      i += 2;
      continue;
    }
    if (marker === 0xd9) {
      out.push(b.subarray(i, i + 2));
      break;
    }
    if (i + 4 > b.length) throw new Error("Truncated JPEG");
    const len = (b[i + 2] << 8) | b[i + 3];
    if (len < 2 || i + 2 + len > b.length) throw new Error("Truncated JPEG");
    if (marker === 0xda) {
      // Start of scan: the compressed image follows. Metadata segments can
      // only come before it, so copy the rest as is.
      out.push(b.subarray(i));
      break;
    }
    const seg = b.subarray(i, i + 2 + len);
    if (keepJpegSegment(marker, b.subarray(i + 4, i + 2 + len))) out.push(seg);
    i += 2 + len;
  }
  return concat(out);
}

// --------------------------------------------------------------------- WebP

const VP8X_EXIF = 0x08;
const VP8X_XMP = 0x04;

function stripWebp(b: Uint8Array): Uint8Array {
  const riffSize = readU32(b, 4);
  const end = Math.min(b.length, 8 + riffSize);
  const chunks: Uint8Array[] = [];
  let i = 12;
  while (i + 8 <= end) {
    const id = ascii(b, i, 4);
    const size = readU32(b, i + 4);
    const total = 8 + size + (size & 1);
    if (i + 8 + size > end) throw new Error("Truncated WebP");
    if (id !== "EXIF" && id !== "XMP ") {
      const chunk = b.slice(i, Math.min(i + total, end));
      if (id === "VP8X" && size >= 1) chunk[8] &= ~(VP8X_EXIF | VP8X_XMP) & 0xff;
      chunks.push(chunk);
    }
    i += total;
  }
  const body = concat(chunks);
  const header = new Uint8Array(12);
  header.set(b.subarray(0, 4), 0);
  writeU32(header, 4, 4 + body.length);
  header.set(b.subarray(8, 12), 8);
  return concat([header, body]);
}

function readU32(b: Uint8Array, at: number): number {
  return (b[at] | (b[at + 1] << 8) | (b[at + 2] << 16) | (b[at + 3] << 24)) >>> 0;
}

function writeU32(b: Uint8Array, at: number, v: number) {
  b[at] = v & 0xff;
  b[at + 1] = (v >>> 8) & 0xff;
  b[at + 2] = (v >>> 16) & 0xff;
  b[at + 3] = (v >>> 24) & 0xff;
}

function concat(parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}
