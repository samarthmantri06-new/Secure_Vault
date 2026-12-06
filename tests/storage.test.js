import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createNodeRouter } from '../server/storage/nodeRouter.js';

test('Local 3-node router distributes k1-k2 -> nodeA, k3-k4 -> nodeB, k5 -> nodeC and deletes all', async () => {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'sv-nodes-'));
  const storageDirs = {
    nodeA: path.join(tmp, 'storage_1'),
    nodeB: path.join(tmp, 'storage_2'),
    nodeC: path.join(tmp, 'storage_3'),
  };
  const router = createNodeRouter({ storageMode: 'local', storageDirs });
  const vaultId = '550e8400-e29b-41d4-a716-446655440000';
  const buffers = [1, 2, 3, 4, 5].map((i) => Buffer.from(`png-shard-${i}`));

  await router.saveShards(vaultId, buffers);

  assert.deepEqual((await fs.readdir(storageDirs.nodeA)).sort(), [`${vaultId}_k1.png`, `${vaultId}_k2.png`]);
  assert.deepEqual((await fs.readdir(storageDirs.nodeB)).sort(), [`${vaultId}_k3.png`, `${vaultId}_k4.png`]);
  assert.deepEqual(await fs.readdir(storageDirs.nodeC), [`${vaultId}_k5.png`]);

  const fetched = await router.fetchShards(vaultId);
  assert.equal(fetched.length, 5);

  const deletedCount = await router.deleteShards(vaultId);
  assert.equal(deletedCount, 5);
  assert.equal((await router.fetchShards(vaultId)).length, 0);

  await fs.rm(tmp, { recursive: true, force: true });
});
