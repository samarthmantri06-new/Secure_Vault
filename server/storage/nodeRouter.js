import { createLocalNode } from './localNode.js';
import { createGdriveNode } from './gdriveNode.js';
import { createDropboxNode } from './dropboxNode.js';

export function createNodeRouter({ storageMode = 'local', storageDirs, cloud = {}, fetchImpl = fetch }) {
  const nodeC = createLocalNode(storageDirs.nodeC);
  const nodeA =
    storageMode === 'cloud'
      ? createGdriveNode({
          folderId: cloud.driveFolderId,
          clientSecretPath: cloud.googleClientSecretPath,
          tokenPath: cloud.googleTokenPath,
          fetchImpl,
        })
      : createLocalNode(storageDirs.nodeA);

  const nodeB =
    storageMode === 'cloud'
      ? createDropboxNode({
          secretsPath: cloud.dropboxSecretsPath,
          fetchImpl,
        })
      : createLocalNode(storageDirs.nodeB);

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
        const files = await node.listVaultShards(vaultId);
        for (const file of files) {
          const buf = await node.readShard(file);
          results.push({ filename: file.name, data: buf.toString('base64') });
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
