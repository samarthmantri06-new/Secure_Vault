import test from 'node:test';
import assert from 'node:assert/strict';
import { generateAesKey } from '../client/crypto/generateKey.js';
import { generateIv } from '../client/crypto/generateIv.js';
import { encryptBytes } from '../client/crypto/encryptBytes.js';
import { decryptBytes } from '../client/crypto/decryptBytes.js';
import { buildHeader } from '../client/container/buildHeader.js';
import { packPayload } from '../client/container/packPayload.js';
import { unpackPayload } from '../client/container/unpackPayload.js';
import { packEncFile } from '../client/container/packEncFile.js';
import { unpackEncFile } from '../client/container/unpackEncFile.js';

test('.enc container packs/unpacks independently of filename and protects header via AAD', async () => {
  const key = await generateAesKey();
  const iv = generateIv();
  const vaultId = '550e8400-e29b-41d4-a716-446655440000';
  const headerBytes = buildHeader({ vaultId, iv });

  const originalData = new TextEncoder().encode('secret report contents');
  const payload = packPayload('my_secret_report.txt', 'text/plain', originalData);
  const ciphertext = await encryptBytes(key, payload, iv, headerBytes);
  const encFileBytes = packEncFile(headerBytes, ciphertext);

  // User renames file to anything on disk; unpack only reads bytes
  const unpacked = unpackEncFile(encFileBytes);
  assert.equal(unpacked.header.vaultId, vaultId);

  const decryptedPayload = await decryptBytes(key, unpacked.ciphertext, unpacked.iv, unpacked.headerBytes);
  const restored = unpackPayload(decryptedPayload);
  assert.equal(restored.name, 'my_secret_report.txt');
  assert.equal(restored.type, 'text/plain');
  assert.deepEqual(restored.data, originalData);
});
