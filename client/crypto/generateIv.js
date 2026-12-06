export function generateIv() {
  return globalThis.crypto.getRandomValues(new Uint8Array(12));
}
