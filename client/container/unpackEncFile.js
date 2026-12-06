import { CONTAINER_MAGIC, CONTAINER_VERSION, HEADER_PREFIX_BYTES } from './magic.js';

const decoder = new TextDecoder();

function hexToBytes(hex) {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function unpackEncFile(encBytes) {
  if (encBytes.length < HEADER_PREFIX_BYTES) {
    throw new Error('File too small to be a SecureVault .enc container');
  }
  for (let i = 0; i < 4; i++) {
    if (encBytes[i] !== CONTAINER_MAGIC[i]) {
      throw new Error('Invalid SecureVault file signature');
    }
  }
  if (encBytes[4] !== CONTAINER_VERSION) {
    throw new Error(`Unsupported SecureVault container version: ${encBytes[4]}`);
  }
  const headerLen = new DataView(encBytes.buffer, encBytes.byteOffset, HEADER_PREFIX_BYTES).getUint32(5, false);
  const headerEnd = HEADER_PREFIX_BYTES + headerLen;
  if (headerEnd > encBytes.length) {
    throw new Error('Corrupted SecureVault header length');
  }
  const headerBytes = encBytes.subarray(HEADER_PREFIX_BYTES, headerEnd);
  const header = JSON.parse(decoder.decode(headerBytes));
  const iv = hexToBytes(header.iv);
  const ciphertext = encBytes.subarray(headerEnd);
  return { header, headerBytes, iv, ciphertext };
}
