export async function encryptBytes(key, plaintext, iv, additionalData) {
  const params = { name: 'AES-GCM', iv };
  if (additionalData) params.additionalData = additionalData;
  const buf = await globalThis.crypto.subtle.encrypt(params, key, plaintext);
  return new Uint8Array(buf);
}
