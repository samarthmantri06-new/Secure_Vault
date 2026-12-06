import { CONTAINER_MAGIC, CONTAINER_VERSION, HEADER_PREFIX_BYTES } from './magic.js';

export function packEncFile(headerBytes, ciphertext) {
  const out = new Uint8Array(HEADER_PREFIX_BYTES + headerBytes.length + ciphertext.length);
  out.set(CONTAINER_MAGIC, 0);
  out[4] = CONTAINER_VERSION;
  new DataView(out.buffer).setUint32(5, headerBytes.length, false);
  out.set(headerBytes, HEADER_PREFIX_BYTES);
  out.set(ciphertext, HEADER_PREFIX_BYTES + headerBytes.length);
  return out;
}
