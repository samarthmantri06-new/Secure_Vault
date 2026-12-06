export async function exportRawKey(cryptoKey) {
  const buf = await globalThis.crypto.subtle.exportKey('raw', cryptoKey);
  return new Uint8Array(buf);
}
