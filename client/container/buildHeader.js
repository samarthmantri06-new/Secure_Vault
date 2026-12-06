const encoder = new TextEncoder();

export function buildHeader({ vaultId, iv, createdAt = new Date().toISOString() }) {
  if (!vaultId) throw new Error('vaultId is required');
  if (!(iv instanceof Uint8Array) || iv.length !== 12) {
    throw new Error('iv must be a 12-byte Uint8Array');
  }
  const ivHex = Array.from(iv, (b) => b.toString(16).padStart(2, '0')).join('');
  return encoder.encode(JSON.stringify({ vaultId, iv: ivHex, createdAt }));
}
