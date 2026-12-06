import { createLocalNode } from './localNode.js';

export function createNodeRouter({ storageMode, storageDirs }) {
  if (storageMode !== 'local') {
    throw new Error(`STORAGE_MODE="${storageMode}" is not enabled yet; use "local" for Phase 3–6`);
  }

  const nodeA = createLocalNode(storageDirs.nodeA);
  const nodeB = createLocalNode(storageDirs.nodeB);
  const nodeC = createLocalNode(storageDirs.nodeC);

  function pickNode(shareIndex) {
    if (shareIndex <= 2) return nodeA;
    if (shareIndex <= 4) return nodeB;
    return nodeC;
  }

  return {
    async saveShards(vaultId, shardBuffers) {
      if (!Array.isArray(shardBuffers) || shardBuffers.length !== 5) {
        throw new Error('Expected exactly 5 shard PNGs');
      }
      await Promise.all(
        shardBuffers.map((buf, idx) => {
          const shareIndex = idx + 1;
          const filename = `${vaultId}_k${shareIndex}.png`;
          return pickNode(shareIndex).saveShard(filename, buf);
        })
      );
    },

    async fetchShards(vaultId) {
      const nodes = [nodeA, nodeB, nodeC];
      const results = [];
      for (const node of nodes) {
        const names = await node.listVaultShards(vaultId);
        for (const name of names) {
          const buf = await node.readShard(name);
          results.push({ filename: name, data: buf.toString('base64') });
        }
      }
      return results;
    },

    async deleteShards(vaultId) {
      const counts = await Promise.all([
        nodeA.deleteVaultShards(vaultId),
        nodeB.deleteVaultShards(vaultId),
        nodeC.deleteVaultShards(vaultId),
      ]);
      return counts.reduce((a, b) => a + b, 0);
    },
  };
}
