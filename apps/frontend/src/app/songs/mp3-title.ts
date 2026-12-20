const MAX_TAG_BYTES = 5 * 1024 * 1024;

const DECODERS = ['iso-8859-1', 'utf-16', 'utf-16be', 'utf-8'];

function syncsafe(bytes: Uint8Array, offset: number): number {
  return (bytes[offset] << 21) | (bytes[offset + 1] << 14) | (bytes[offset + 2] << 7) | bytes[offset + 3];
}

function plain(bytes: Uint8Array, offset: number): number {
  return ((bytes[offset] << 24) | (bytes[offset + 1] << 16) | (bytes[offset + 2] << 8) | bytes[offset + 3]) >>> 0;
}

/** Number of bytes to read to cover the whole ID3v2 tag, or 0 when `header` is not one. */
export function id3TagLength(header: Uint8Array): number {
  const isId3 = header.length >= 10 && header[0] === 0x49 && header[1] === 0x44 && header[2] === 0x33;
  return isId3 ? 10 + syncsafe(header, 6) : 0;
}

/** Reads the title (TIT2) frame of an ID3v2.3/2.4 tag, or null when there is none. */
export function parseId3Title(bytes: Uint8Array): string | null {
  const length = id3TagLength(bytes);
  if (length === 0) {
    return null;
  }
  const version = bytes[3];
  const end = Math.min(length, bytes.length);
  let offset = 10;
  while (offset + 10 <= end && bytes[offset] !== 0) {
    const id = String.fromCharCode(...bytes.subarray(offset, offset + 4));
    const size = version === 4 ? syncsafe(bytes, offset + 4) : plain(bytes, offset + 4);
    const start = offset + 10;
    if (id === 'TIT2' && size > 1 && start + size <= bytes.length) {
      const text = new TextDecoder(DECODERS[bytes[start]] ?? 'iso-8859-1').decode(bytes.subarray(start + 1, start + size));
      // Drop the terminating NULs and any byte-order mark left over.
      const title = text.replace(/\0+$/, '').replace(/^\uFEFF/, '').trim();
      return title.length > 0 ? title : null;
    }
    offset = start + size;
  }
  return null;
}

/** The mp3's title tag, falling back to the file name without its extension. */
export async function readMp3Title(file: File): Promise<string> {
  const header = new Uint8Array(await file.slice(0, 10).arrayBuffer());
  const length = Math.min(id3TagLength(header), MAX_TAG_BYTES);
  const title = length > 0 ? parseId3Title(new Uint8Array(await file.slice(0, length).arrayBuffer())) : null;
  return title ?? file.name.replace(/\.[^.]+$/, '');
}
