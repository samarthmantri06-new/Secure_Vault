import fs from 'node:fs/promises';
import path from 'node:path';

export function createLocalNode(dirPath) {
  return {
    async ensureDir() {
      await fs.mkdir(dirPath, { recursive: true });
    },

    async saveShard(filename, buffer) {
      await fs.mkdir(dirPath, { recursive: true });
      await fs.writeFile(path.join(dirPath, filename), buffer);
    },

    async listVaultShards(vaultId) {
      await fs.mkdir(dirPath, { recursive: true });
      const entries = await fs.readdir(dirPath);
      const prefix = `${vaultId}_k`;
      return entries.filter((name) => name.startsWith(prefix) && name.endsWith('.png'));
    },

    async readShard(filename) {
      return fs.readFile(path.join(dirPath, filename));
    },

    async deleteVaultShards(vaultId) {
      const files = await this.listVaultShards(vaultId);
      await Promise.all(
        files.map((name) => fs.rm(path.join(dirPath, name), { force: true }))
      );
      return files.length;
    },
  };
}
