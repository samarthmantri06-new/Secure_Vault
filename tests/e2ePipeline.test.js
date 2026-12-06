import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../server/app.js';
import { createNodeRouter } from '../server/storage/nodeRouter.js';
import { generateAesKey } from '../client/crypto/generateKey.js';
import { exportRawKey } from '../client/crypto/exportKey.js';
import { importRawKey } from '../client/crypto/importKey.js';
import { generateIv } from '../client/crypto/generateIv.js';
import { encryptBytes } from '../client/crypto/encryptBytes.js';
import { decryptBytes } from '../client/crypto/decryptBytes.js';
import { buildHeader } from '../client/container/buildHeader.js';
import { packPayload } from '../client/container/packPayload.js';
import { unpackPayload } from '../client/container/unpackPayload.js';
import { packEncFile } from '../client/container/packEncFile.js';
import { unpackEncFile } from '../client/container/unpackEncFile.js';
import { splitSecret } from '../client/shamir/splitSecret.js';
import { combineShares } from '../client/shamir/combineShares.js';
import { encodeStegoFrame } from '../client/stego/frameEncode.js';
import { bytesToBits } from '../client/stego/bytesToBits.js';
import { embedBitsInRgba } from '../client/stego/lsbEmbed.js';
import { extractFrameFromRgba } from '../client/stego/extractFrameFromRgba.js';

function createMemoryStore() {
  let seq = 1;
  const users = [];
  const vaults = [];
  const access = [];
  const history = [];
  return {
    userRepo: {
      async createUser(username, password_hash) {
        const u = { id: seq++, username, password_hash };
        users.push(u);
        return u;
      },
      async findByUsername(username) { return users.find((u) => u.username === username) || null; },
      async findById(id) { return users.find((u) => u.id === id) || null; },
    },
    vaultRepo: {
      async createVault(vault_id, owner_id, label) {
        const v = { vault_id, owner_id, label };
        vaults.push(v);
        return v;
      },
      async findById(vault_id) { return vaults.find((v) => v.vault_id === vault_id) || null; },
      async listOwnedByUser(owner_id) { return vaults.filter((v) => v.owner_id === owner_id); },
      async deleteVault(vault_id, owner_id) {
        const idx = vaults.findIndex((v) => v.vault_id === vault_id && v.owner_id === owner_id);
        if (idx === -1) return false;
        vaults.splice(idx, 1);
        return true;
      },
    },
    accessRepo: {
      async grantAccess(vault_id, user_id, granted_by) {
        access.push({ vault_id, user_id, granted_by });
      },
      async revokeAccess(vault_id, user_id) {
        const idx = access.findIndex((a) => a.vault_id === vault_id && a.user_id === user_id);
        if (idx === -1) return false;
        access.splice(idx, 1);
        return true;
      },
      async listAllowedUsers(vault_id) {
        return access.filter((a) => a.vault_id === vault_id);
      },
      async canUserAccessVault(vault_id, user_id) {
        const v = vaults.find((item) => item.vault_id === vault_id);
        return Boolean(v && (v.owner_id === user_id || access.some((a) => a.vault_id === vault_id && a.user_id === user_id)));
      },
    },
    historyRepo: {
      async record(user_id, vault_id, action, filename) { history.push({ user_id, vault_id, action, filename }); },
      async listForUser(user_id) { return history.filter((h) => h.user_id === user_id); },
      async countByAction(user_id) {
        return {
          encrypt_count: history.filter((h) => h.user_id === user_id && h.action === 'Encrypt').length,
          decrypt_count: history.filter((h) => h.user_id === user_id && h.action === 'Decrypt').length,
        };
      },
    },
  };
}

test('E2E pipeline: browser crypto + SVLT + 3-of-5 stego + allowlist + corrupted carrier fallback', async () => {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'sv-e2e-'));
  const repos = createMemoryStore();
  const nodeRouter = createNodeRouter({
    storageMode: 'local',
    storageDirs: {
      nodeA: path.join(tmp, 'storage_1'),
      nodeB: path.join(tmp, 'storage_2'),
      nodeC: path.join(tmp, 'storage_3'),
    },
  });
  const app = createApp({
    config: { sessionSecret: 'e2e-secret', nodeEnv: 'test', photosDir: tmp },
    ...repos,
    nodeRouter,
  });

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    for (const username of ['owner_1', 'friend_2']) {
      await fetch(`${baseUrl}/api/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password: 'Password1!', confirmPassword: 'Password1!' }),
      });
    }
    const signIn = async (username) => {
      const r = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password: 'Password1!' }),
      });
      return { cookie: r.headers.get('set-cookie').split(';')[0], user: await r.json() };
    };
    const owner = await signIn('owner_1');
    const friend = await signIn('friend_2');

    // Client-side encrypt
    const vaultId = globalThis.crypto.randomUUID();
    const key = await generateAesKey();
    const iv = generateIv();
    const headerBytes = buildHeader({ vaultId, iv });
    const secretText = new TextEncoder().encode('confidential E2E payload');
    const payload = packPayload('original_contract.pdf', 'application/pdf', secretText);
    const ciphertext = await encryptBytes(key, payload, iv, headerBytes);
    const encFileBytes = packEncFile(headerBytes, ciphertext);

    // Client-side Shamir + RGBA stego
    const shares = splitSecret(await exportRawKey(key), 3, 5);
    const rgbaCarriers = shares.map((s) => {
      const rgba = new Uint8ClampedArray(32 * 32 * 4).fill(180);
      embedBitsInRgba(rgba, bytesToBits(encodeStegoFrame(s.index, s.data)));
      return rgba;
    });

    const form = new FormData();
    form.append('vaultId', vaultId);
    form.append('label', 'original_contract.pdf');
    rgbaCarriers.forEach((rgba, i) => form.append('shards', new Blob([rgba]), `k${i + 1}.png`));

    const up = await fetch(`${baseUrl}/api/shards`, { method: 'POST', headers: { Cookie: owner.cookie }, body: form });
    assert.equal(up.status, 201);

    // Owner allows friend
    await fetch(`${baseUrl}/api/vaults/${vaultId}/access`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: owner.cookie },
      body: JSON.stringify({ username: 'friend_2' }),
    });

    // Friend fetches shards; simulate 2 corrupted carriers (0 and 1)
    const fetched = await (await fetch(`${baseUrl}/api/shards/${vaultId}`, { headers: { Cookie: friend.cookie } })).json();
    assert.equal(fetched.shards.length, 5);

    const decodedBuffers = fetched.shards.map((s) => new Uint8ClampedArray(Buffer.from(s.data, 'base64')));
    decodedBuffers[0][80] ^= 1;
    decodedBuffers[1][80] ^= 1;

    const validShares = [];
    for (const rgba of decodedBuffers) {
      try {
        validShares.push(extractFrameFromRgba(rgba));
        if (validShares.length === 3) break;
      } catch {
        // Skip corrupted
      }
    }
    assert.equal(validShares.length, 3);

    const unpacked = unpackEncFile(encFileBytes);
    const recoveredKey = await importRawKey(combineShares(validShares));
    const decrypted = await decryptBytes(recoveredKey, unpacked.ciphertext, unpacked.iv, unpacked.headerBytes);
    const restored = unpackPayload(decrypted);
    assert.equal(restored.name, 'original_contract.pdf');
    assert.deepEqual(restored.data, secretText);
  } finally {
    server.close();
    await fs.rm(tmp, { recursive: true, force: true });
  }
});
