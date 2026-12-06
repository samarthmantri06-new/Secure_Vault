import { crc32 } from './crc32.js';
import { STEGO_MAGIC, STEGO_HEADER_BYTES } from './frameEncode.js';

export function decodeStegoFrame(frameBytes) {
  if (frameBytes.length < STEGO_HEADER_BYTES) {
    throw new Error('Stego frame too short');
  }
  if (frameBytes[0] !== STEGO_MAGIC[0] || frameBytes[1] !== STEGO_MAGIC[1]) {
    throw new Error('Invalid stego frame magic');
  }
  const index = frameBytes[2];
  const view = new DataView(frameBytes.buffer, frameBytes.byteOffset, frameBytes.byteLength);
  const len = view.getUint16(3, false);
  const expectedCrc = view.getUint32(5, false);

  if (STEGO_HEADER_BYTES + len > frameBytes.length) {
    throw new Error('Truncated stego frame payload');
  }
  const data = frameBytes.subarray(STEGO_HEADER_BYTES, STEGO_HEADER_BYTES + len);
  if (crc32(data) !== expectedCrc) {
    throw new Error(`Stego carrier CRC32 mismatch for share ${index}`);
  }
  return { index, data };
}
