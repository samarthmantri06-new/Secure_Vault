import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createNodeRouter } from '../server/storage/nodeRouter.js';

test('Cloud 3-node router routes k1-k2 to Google Drive, k3-k4 to Dropbox, and k5 to local storage_3', async () => {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'sv-cloud-'));
  const clientSecretPath = path.join(tmp, 'client_secret.json');
  const tokenPath = path.join(tmp, 'token.json');
  const dropboxSecretsPath = path.join(tmp, 'dropbox_secrets.json');

  await fs.writeFile(clientSecretPath, JSON.stringify({ installed: { client_id: 'gid', client_secret: 'gsec' } }));
  await fs.writeFile(tokenPath, JSON.stringify({ refresh_token: 'gref' }));
  await fs.writeFile(dropboxSecretsPath, JSON.stringify({ APP_KEY: 'dk', APP_SECRET: 'ds', REFRESH_TOKEN: 'dr' }));

  const driveFiles = [];
  const dropboxFiles = [];

  const mockFetch = async (url, opts = {}) => {
    if (url.includes('oauth2.googleapis.com/token')) {
      return new Response(JSON.stringify({ access_token: 'g_tok' }), { status: 200 });
    }
    if (url.includes('api.dropboxapi.com/oauth2/token')) {
      return new Response(JSON.stringify({ access_token: 'd_tok' }), { status: 200 });
    }
    if (url.includes('upload/drive/v3/files')) {
      driveFiles.push({ id: `g_${driveFiles.length + 1}`, name: `k${driveFiles.length + 1}` });
      return new Response(JSON.stringify({ id: 'ok' }), { status: 200 });
    }
    if (url.includes('www.googleapis.com/drive/v3/files?')) {
      return new Response(JSON.stringify({ files: driveFiles }), { status: 200 });
    }
    if (url.includes('www.googleapis.com/drive/v3/files/') && opts.method === 'DELETE') {
      driveFiles.length = 0;
      return new Response(null, { status: 204 });
    }
    if (url.includes('www.googleapis.com/drive/v3/files/')) {
      return new Response(Buffer.from('drive-png'), { status: 200 });
    }
    if (url.includes('content.dropboxapi.com/2/files/upload')) {
      const arg = JSON.parse(opts.headers['Dropbox-API-Arg']);
      dropboxFiles.push({ '.tag': 'file', name: arg.path.slice(1), path_lower: arg.path });
      return new Response('{}', { status: 200 });
    }
    if (url.includes('api.dropboxapi.com/2/files/list_folder')) {
      return new Response(JSON.stringify({ entries: dropboxFiles }), { status: 200 });
    }
    if (url.includes('content.dropboxapi.com/2/files/download')) {
      return new Response(Buffer.from('dropbox-png'), { status: 200 });
    }
    if (url.includes('api.dropboxapi.com/2/files/delete_v2')) {
      dropboxFiles.length = 0;
      return new Response('{}', { status: 200 });
    }
    throw new Error(`Unexpected URL: ${url}`);
  };

  const router = createNodeRouter({
    storageMode: 'cloud',
    storageDirs: { nodeC: path.join(tmp, 'storage_3') },
    cloud: {
      driveFolderId: 'folder123',
      googleClientSecretPath: clientSecretPath,
      googleTokenPath: tokenPath,
      dropboxSecretsPath,
    },
    fetchImpl: mockFetch,
  });

  const vaultId = '550e8400-e29b-41d4-a716-446655440009';
  await router.saveShards(vaultId, [1, 2, 3, 4, 5].map((i) => Buffer.from(`s${i}`)));

  assert.equal(driveFiles.length, 2);
  assert.equal(dropboxFiles.length, 2);
  assert.deepEqual(await fs.readdir(path.join(tmp, 'storage_3')), [`${vaultId}_k5.png`]);

  const fetched = await router.fetchShards(vaultId);
  assert.equal(fetched.length, 5);

  const deleted = await router.deleteShards(vaultId);
  assert.equal(deleted, 5);

  await fs.rm(tmp, { recursive: true, force: true });
});
