import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../server/app.js';
import { createNodeRouter } from '../server/storage/nodeRouter.js';

function createMemoryRepos() {
  let userSeq = 1;
  const users = [];
  const vaults = [];
  const access = [];
  const history = [];

  return {
    userRepo: {
      async createUser(username, password_hash) {
        const u = { id: userSeq++, username, password_hash, created_at: new Date().toISOString() };
        users.push(u);
        return u;
      },
      async findByUsername(username) {
        return users.find((u) => u.username === username) || null;
      },
      async findById(id) {
        return users.find((u) => u.id === id) || null;
      },
    },
    vaultRepo: {
      async createVault(vault_id, owner_id, label = '') {
        const v = { vault_id, owner_id, label, created_at: new Date().toISOString() };
        vaults.push(v);
        return v;
      },
      async findById(vault_id) {
        return vaults.find((v) => v.vault_id === vault_id) || null;
      },
      async listOwnedByUser(owner_id) {
        return vaults.filter((v) => v.owner_id === owner_id);
      },
      async deleteVault(vault_id, owner_id) {
        const idx = vaults.findIndex((v) => v.vault_id === vault_id && v.owner_id === owner_id);
        if (idx === -1) return false;
        vaults.splice(idx, 1);
        for (let i = access.length - 1; i >= 0; i--) {
          if (access[i].vault_id === vault_id) access.splice(i, 1);
        }
        return true;
      },
    },
    accessRepo: {
      async grantAccess(vault_id, user_id, granted_by) {
        if (!access.some((a) => a.vault_id === vault_id && a.user_id === user_id)) {
          access.push({ vault_id, user_id, granted_by, granted_at: new Date().toISOString() });
        }
      },
      async revokeAccess(vault_id, user_id) {
        const idx = access.findIndex((a) => a.vault_id === vault_id && a.user_id === user_id);
        if (idx === -1) return false;
        access.splice(idx, 1);
        return true;
      },
      async listAllowedUsers(vault_id) {
        return access
          .filter((a) => a.vault_id === vault_id)
          .map((a) => ({
            user_id: a.user_id,
            username: users.find((u) => u.id === a.user_id)?.username,
            granted_at: a.granted_at,
          }));
      },
      async canUserAccessVault(vault_id, user_id) {
        const v = vaults.find((item) => item.vault_id === vault_id);
        if (!v) return false;
        if (v.owner_id === user_id) return true;
        return access.some((a) => a.vault_id === vault_id && a.user_id === user_id);
      },
    },
    historyRepo: {
      async record(user_id, vault_id, action, filename) {
        history.push({ user_id, vault_id, action, filename, created_at: new Date().toISOString() });
      },
      async listForUser(user_id) {
        return history.filter((h) => h.user_id === user_id);
      },
      async countByAction(user_id) {
        return {
          encrypt_count: history.filter((h) => h.user_id === user_id && h.action === 'Encrypt').length,
          decrypt_count: history.filter((h) => h.user_id === user_id && h.action === 'Decrypt').length,
        };
      },
    },
  };
}

test('Vault routes: signup, login, shard upload, allowlist allow/disallow, and vault deletion', async () => {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'sv-api-'));
  const repos = createMemoryRepos();
  const nodeRouter = createNodeRouter({
    storageMode: 'local',
    storageDirs: {
      nodeA: path.join(tmp, 'storage_1'),
      nodeB: path.join(tmp, 'storage_2'),
      nodeC: path.join(tmp, 'storage_3'),
    },
  });

  const app = createApp({
    config: { sessionSecret: 'test-secret', nodeEnv: 'test', photosDir: tmp },
    ...repos,
    nodeRouter,
  });

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    // 1. Signup Alice & Bob
    for (const u of ['alice_1', 'bob_2']) {
      const res = await fetch(`${baseUrl}/api/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: u, password: 'Password1!', confirmPassword: 'Password1!' }),
      });
      assert.equal(res.status, 201);
    }

    // 2. Login Alice & Bob
    const login = async (username) => {
      const res = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password: 'Password1!' }),
      });
      assert.equal(res.status, 200);
      const cookie = res.headers.get('set-cookie').split(';')[0];
      const body = await res.json();
      return { cookie, user: body };
    };

    const alice = await login('alice_1');
    const bob = await login('bob_2');

    // 3. Alice uploads 5 shard PNGs
    const vaultId = '550e8400-e29b-41d4-a716-446655440001';
    const form = new FormData();
    form.append('vaultId', vaultId);
    form.append('label', 'budget.pdf');
    for (let i = 1; i <= 5; i++) {
      form.append('shards', new Blob([`shard-${i}`], { type: 'image/png' }), `k${i}.png`);
    }
    const uploadRes = await fetch(`${baseUrl}/api/shards`, {
      method: 'POST',
      headers: { Cookie: alice.cookie },
      body: form,
    });
    assert.equal(uploadRes.status, 201);

    // 4. Bob is denied before allowlist
    const deniedRes = await fetch(`${baseUrl}/api/shards/${vaultId}`, { headers: { Cookie: bob.cookie } });
    assert.equal(deniedRes.status, 403);

    // 5. Alice allows Bob
    const grantRes = await fetch(`${baseUrl}/api/vaults/${vaultId}/access`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: alice.cookie },
      body: JSON.stringify({ username: 'bob_2' }),
    });
    assert.equal(grantRes.status, 201);

    // 6. Bob can now fetch shards
    const allowedRes = await fetch(`${baseUrl}/api/shards/${vaultId}`, { headers: { Cookie: bob.cookie } });
    assert.equal(allowedRes.status, 200);
    const allowedBody = await allowedRes.json();
    assert.equal(allowedBody.shards.length, 5);

    // 7. Alice disallows Bob
    const revokeRes = await fetch(`${baseUrl}/api/vaults/${vaultId}/access/${bob.user.id}`, {
      method: 'DELETE',
      headers: { Cookie: alice.cookie },
    });
    assert.equal(revokeRes.status, 200);

    const deniedAgain = await fetch(`${baseUrl}/api/shards/${vaultId}`, { headers: { Cookie: bob.cookie } });
    assert.equal(deniedAgain.status, 403);

    // 8. Bob cannot delete Alice's vault, Alice can
    const bobDel = await fetch(`${baseUrl}/api/vaults/${vaultId}`, {
      method: 'DELETE',
      headers: { Cookie: bob.cookie },
    });
    assert.equal(bobDel.status, 403);

    const aliceDel = await fetch(`${baseUrl}/api/vaults/${vaultId}`, {
      method: 'DELETE',
      headers: { Cookie: alice.cookie },
    });
    assert.equal(aliceDel.status, 200);
    assert.equal((await nodeRouter.fetchShards(vaultId)).length, 0);
  } finally {
    server.close();
    await fs.rm(tmp, { recursive: true, force: true });
  }
});
