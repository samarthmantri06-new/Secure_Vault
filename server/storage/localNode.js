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
      return entries
        .filter((name) => name.startsWith(prefix) && name.endsWith('.png'))
        .map((name) => ({ name }));
    },

    async readShard(file) {
      const filename = typeof file === 'string' ? file : file.name;
      return fs.readFile(path.join(dirPath, filename));
    },

    async deleteVaultShards(vaultId) {
      const files = await this.listVaultShards(vaultId);
      await Promise.all(
        files.map((f) => fs.rm(path.join(dirPath, f.name), { force: true }))
      );
      return files.length;
    },
  };
}
