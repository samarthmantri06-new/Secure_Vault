export async function decryptBytes(key, ciphertext, iv, additionalData) {
  const params = { name: 'AES-GCM', iv };
  if (additionalData) params.additionalData = additionalData;
  const buf = await globalThis.crypto.subtle.decrypt(params, key, ciphertext);
  return new Uint8Array(buf);
}
