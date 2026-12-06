import { STEGO_MAGIC, STEGO_HEADER_BYTES } from './frameEncode.js';
import { decodeStegoFrame } from './frameDecode.js';
import { extractBitsFromRgba } from './lsbExtract.js';
import { bitsToBytes } from './bitsToBytes.js';

export function extractFrameFromRgba(rgbaPixels) {
  const headerBits = extractBitsFromRgba(rgbaPixels, STEGO_HEADER_BYTES * 8);
  const headerBytes = bitsToBytes(headerBits);

  if (headerBytes[0] !== STEGO_MAGIC[0] || headerBytes[1] !== STEGO_MAGIC[1]) {
    throw new Error('Carrier PNG does not contain a valid SecureVault share');
  }
  const payloadLen = new DataView(headerBytes.buffer).getUint16(3, false);
  const totalBytes = STEGO_HEADER_BYTES + payloadLen;
  const fullBits = extractBitsFromRgba(rgbaPixels, totalBytes * 8);
  return decodeStegoFrame(bitsToBytes(fullBits));
}
