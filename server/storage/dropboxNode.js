import { getDropboxAccessToken } from './dropboxClient.js';

export function createDropboxNode({ secretsPath, fetchImpl = fetch }) {
  async function getToken() {
    return getDropboxAccessToken({ secretsPath, fetchImpl });
  }

  return {
    async saveShard(filename, buffer) {
      const token = await getToken();
      const res = await fetchImpl('https://content.dropboxapi.com/2/files/upload', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/octet-stream',
          'Dropbox-API-Arg': JSON.stringify({ path: `/${filename}`, mode: 'overwrite' }),
        },
        body: buffer,
      });
      if (!res.ok) throw new Error(`Dropbox upload failed (${res.status})`);
    },

    async listVaultShards(vaultId) {
      const token = await getToken();
      const res = await fetchImpl('https://api.dropboxapi.com/2/files/list_folder', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ path: '' }),
      });
      if (!res.ok) throw new Error(`Dropbox list failed (${res.status})`);
      const data = await res.json();
      const prefix = `${vaultId}_k`;
      return (data.entries || [])
        .filter((e) => e['.tag'] === 'file' && e.name.startsWith(prefix) && e.name.endsWith('.png'))
        .map((e) => ({ name: e.name, path: e.path_lower || `/${e.name}` }));
    },

    async readShard(file) {
      const token = await getToken();
      const res = await fetchImpl('https://content.dropboxapi.com/2/files/download', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Dropbox-API-Arg': JSON.stringify({ path: file.path || `/${file.name}` }),
        },
      });
      if (!res.ok) throw new Error(`Dropbox download failed (${res.status})`);
      return Buffer.from(await res.arrayBuffer());
    },

    async deleteVaultShards(vaultId) {
      const token = await getToken();
      const files = await this.listVaultShards(vaultId);
      await Promise.all(
        files.map((f) =>
          fetchImpl('https://api.dropboxapi.com/2/files/delete_v2', {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ path: f.path || `/${f.name}` }),
          })
        )
      );
      return files.length;
    },
  };
}
