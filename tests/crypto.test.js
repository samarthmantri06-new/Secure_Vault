import test from 'node:test';
import assert from 'node:assert/strict';
import { generateAesKey } from '../client/crypto/generateKey.js';
import { exportRawKey } from '../client/crypto/exportKey.js';
import { importRawKey } from '../client/crypto/importKey.js';
import { generateIv } from '../client/crypto/generateIv.js';
import { encryptBytes } from '../client/crypto/encryptBytes.js';
import { decryptBytes } from '../client/crypto/decryptBytes.js';

test('AES-256-GCM round-trip with export/import and AAD', async () => {
  const key = await generateAesKey();
  const raw = await exportRawKey(key);
  assert.equal(raw.length, 32);

  const iv = generateIv();
  const aad = new TextEncoder().encode('{"vaultId":"abc"}');
  const plaintext = new TextEncoder().encode('hello securevault v2');

  const ciphertext = await encryptBytes(key, plaintext, iv, aad);
  const reimported = await importRawKey(raw);
  const decrypted = await decryptBytes(reimported, ciphertext, iv, aad);

  assert.deepEqual(decrypted, plaintext);
});

test('AES-256-GCM rejects tampered AAD', async () => {
  const key = await generateAesKey();
  const iv = generateIv();
  const aad = new TextEncoder().encode('{"vaultId":"abc"}');
  const ciphertext = await encryptBytes(key, new Uint8Array([1, 2, 3]), iv, aad);

  const badAad = new TextEncoder().encode('{"vaultId":"xyz"}');
  await assert.rejects(() => decryptBytes(key, ciphertext, iv, badAad));
});
