import { describe, expect, it } from 'vitest';
import { parseId3Title } from './mp3-title';

function syncsafeBytes(value: number): number[] {
  return [(value >> 21) & 0x7f, (value >> 14) & 0x7f, (value >> 7) & 0x7f, value & 0x7f];
}

function frame(id: string, body: number[], version: 3 | 4): number[] {
  const size = version === 4 ? syncsafeBytes(body.length) : [0, 0, (body.length >> 8) & 0xff, body.length & 0xff];
  return [...[...id].map((c) => c.charCodeAt(0)), ...size, 0, 0, ...body];
}

function tag(frames: number[][], version: 3 | 4): Uint8Array {
  const body = frames.flat();
  return new Uint8Array([0x49, 0x44, 0x33, version, 0, 0, ...syncsafeBytes(body.length), ...body]);
}

const text = (value: string) => [...value].map((c) => c.charCodeAt(0));

describe('parseId3Title', () => {
  it('reads a latin-1 title after another frame (v2.3)', () => {
    const bytes = tag([frame('TPE1', [0, ...text('Artist')], 3), frame('TIT2', [0, ...text('My song')], 3)], 3);
    expect(parseId3Title(bytes)).toBe('My song');
  });

  it('reads a utf-8 title (v2.4)', () => {
    const bytes = tag([frame('TIT2', [3, ...new TextEncoder().encode('Café')], 4)], 4);
    expect(parseId3Title(bytes)).toBe('Café');
  });

  it('reads a utf-16 title with a byte-order mark', () => {
    const utf16 = [0xff, 0xfe, ...[...'Hi'].flatMap((c) => [c.charCodeAt(0), 0])];
    expect(parseId3Title(tag([frame('TIT2', [1, ...utf16], 3)], 3))).toBe('Hi');
  });

  it('skips the extended header of a v2.3 tag', () => {
    const extended = [0, 0, 0, 6, 0, 0, 0, 0, 0, 0];
    const body = [...extended, ...frame('TIT2', [0, ...text('After header')], 3)];
    const bytes = new Uint8Array([0x49, 0x44, 0x33, 3, 0, 0x40, ...syncsafeBytes(body.length), ...body]);
    expect(parseId3Title(bytes)).toBe('After header');
  });

  it('returns null without a title frame or without an ID3 tag', () => {
    expect(parseId3Title(tag([frame('TPE1', [0, ...text('Artist')], 3)], 3))).toBeNull();
    expect(parseId3Title(new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]))).toBeNull();
  });
});
