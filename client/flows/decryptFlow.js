import { importRawKey } from '../crypto/importKey.js';
import { decryptBytes } from '../crypto/decryptBytes.js';
import { unpackEncFile } from '../container/unpackEncFile.js';
import { unpackPayload } from '../container/unpackPayload.js';
import { combineShares } from '../shamir/combineShares.js';
import { extractFrameFromRgba } from '../stego/extractFrameFromRgba.js';
import { base64PngToImageData } from '../stego/canvasBridge.js';
import { fetchShards } from '../api/vaultApi.js';
import { recordDecrypt } from '../api/historyApi.js';
import { downloadBlob } from './downloadBlob.js';

export async function decryptFileInBrowser(encFile, onStage = () => {}) {
  onStage('Reading SVLT container header...');
  const encBytes = new Uint8Array(await encFile.arrayBuffer());
  const { header, headerBytes, iv, ciphertext } = unpackEncFile(encBytes);

  onStage('Fetching carrier PNGs from storage nodes...');
  const { shards } = await fetchShards(header.vaultId);

  onStage('Extracting & verifying shares (CRC32)...');
  const validShares = [];
  for (const shard of shards) {
    try {
      const { imageData } = await base64PngToImageData(shard.data);
      const frame = extractFrameFromRgba(imageData.data);
      validShares.push(frame);
      if (validShares.length === 3) break;
    } catch {
      // Skip corrupted carrier and try remaining shards
    }
  }

  if (validShares.length < 3) {
    throw new Error(`Only ${validShares.length}/3 valid shares could be recovered`);
  }

  onStage('Reconstructing key & decrypting in browser...');
  const rawKey = combineShares(validShares);
  const key = await importRawKey(rawKey);
  const decryptedPayload = await decryptBytes(key, ciphertext, iv, headerBytes);
  const restored = unpackPayload(decryptedPayload);

  await recordDecrypt(header.vaultId, restored.name).catch(() => {});
  downloadBlob(new Blob([restored.data], { type: restored.type }), restored.name);
  onStage(`Restored ${restored.name}`);
  return { vaultId: header.vaultId, filename: restored.name };
}
