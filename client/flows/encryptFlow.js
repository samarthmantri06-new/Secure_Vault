import { generateAesKey } from '../crypto/generateKey.js';
import { exportRawKey } from '../crypto/exportKey.js';
import { generateIv } from '../crypto/generateIv.js';
import { encryptBytes } from '../crypto/encryptBytes.js';
import { buildHeader } from '../container/buildHeader.js';
import { packPayload } from '../container/packPayload.js';
import { packEncFile } from '../container/packEncFile.js';
import { splitSecret } from '../shamir/splitSecret.js';
import { encodeStegoFrame } from '../stego/frameEncode.js';
import { bytesToBits } from '../stego/bytesToBits.js';
import { embedBitsInRgba } from '../stego/lsbEmbed.js';
import { base64PngToImageData, blobToImageData, imageDataToPngBlob } from '../stego/canvasBridge.js';
import { generateCarrierBlob } from '../stego/generateCarrier.js';
import { fetchRandomCarriers, uploadShards } from '../api/vaultApi.js';
import { downloadBlob } from './downloadBlob.js';

async function prepareCarrierImageData(base64Carriers) {
  const list = [];
  for (let i = 0; i < 5; i++) {
    if (base64Carriers[i]) {
      list.push(await base64PngToImageData(base64Carriers[i]));
    } else {
      const fallbackBlob = await generateCarrierBlob();
      list.push(await blobToImageData(fallbackBlob));
    }
  }
  return list;
}

export async function encryptFileInBrowser(file, onStage = () => {}) {
  onStage('Generating AES-256-GCM key & SVLT container...');
  const vaultId = globalThis.crypto.randomUUID();
  const key = await generateAesKey();
  const iv = generateIv();
  const headerBytes = buildHeader({ vaultId, iv });

  const rawFileBytes = new Uint8Array(await file.arrayBuffer());
  const payload = packPayload(file.name, file.type, rawFileBytes);
  const ciphertext = await encryptBytes(key, payload, iv, headerBytes);
  const encBytes = packEncFile(headerBytes, ciphertext);

  onStage('Splitting key (3-of-5 Shamir) & embedding into PNG carriers...');
  const rawKey = await exportRawKey(key);
  const shares = splitSecret(rawKey, 3, 5);
  const serverCarriers = await fetchRandomCarriers();
  const carriers = await prepareCarrierImageData(serverCarriers);

  const shardBlobs = await Promise.all(
    shares.map(async (share, i) => {
      const frame = encodeStegoFrame(share.index, share.data);
      const bits = bytesToBits(frame);
      const { canvas, ctx, imageData } = carriers[i];
      embedBitsInRgba(imageData.data, bits);
      return imageDataToPngBlob(canvas, ctx, imageData);
    })
  );

  onStage('Distributing 5 PNG carriers to storage nodes...');
  await uploadShards(vaultId, file.name, shardBlobs);

  const baseName = file.name.replace(/\.[^.]+$/, '') || 'vault_file';
  downloadBlob(new Blob([encBytes], { type: 'application/octet-stream' }), `${baseName}.enc`);
  onStage(`Done — Vault ${vaultId} sealed.`);
  return { vaultId, encFilename: `${baseName}.enc` };
}
