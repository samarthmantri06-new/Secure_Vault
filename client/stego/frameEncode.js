import { crc32 } from './crc32.js';

export const STEGO_MAGIC = [0x53, 0x48]; // "SH"
export const STEGO_HEADER_BYTES = 9; // 2B magic + 1B index + 2B length + 4B crc32

export function encodeStegoFrame(shareIndex, shareBytes) {
  const out = new Uint8Array(STEGO_HEADER_BYTES + shareBytes.length);
  out[0] = STEGO_MAGIC[0];
  out[1] = STEGO_MAGIC[1];
  out[2] = shareIndex & 0xff;
  const view = new DataView(out.buffer);
  view.setUint16(3, shareBytes.length, false);
  view.setUint32(5, crc32(shareBytes), false);
  out.set(shareBytes, STEGO_HEADER_BYTES);
  return out;
}
