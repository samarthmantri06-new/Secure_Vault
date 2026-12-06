import { getDriveAccessToken } from './gdriveClient.js';

export function createGdriveNode({ folderId, clientSecretPath, tokenPath, fetchImpl = fetch }) {
  async function authHeaders() {
    const token = await getDriveAccessToken({ clientSecretPath, tokenPath, fetchImpl });
    return { Authorization: `Bearer ${token}` };
  }

  return {
    async saveShard(filename, buffer) {
      const headers = await authHeaders();
      const boundary = `sv_${Date.now()}`;
      const meta = JSON.stringify({ name: filename, parents: [folderId] });
      const head = Buffer.from(
        `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n` +
        `--${boundary}\r\nContent-Type: image/png\r\n\r\n`
      );
      const tail = Buffer.from(`\r\n--${boundary}--`);
      const body = Buffer.concat([head, buffer, tail]);

      const res = await fetchImpl('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
        method: 'POST',
        headers: { ...headers, 'Content-Type': `multipart/related; boundary=${boundary}` },
        body,
      });
      if (!res.ok) throw new Error(`Google Drive upload failed (${res.status})`);
    },

    async listVaultShards(vaultId) {
      const headers = await authHeaders();
      const q = `'${folderId}' in parents and name contains '${vaultId}_k' and trashed=false`;
      const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id,name)`;
      const res = await fetchImpl(url, { headers });
      if (!res.ok) throw new Error(`Google Drive list failed (${res.status})`);
      const data = await res.json();
      return data.files || [];
    },

    async readShard(file) {
      const headers = await authHeaders();
      const res = await fetchImpl(`https://www.googleapis.com/drive/v3/files/${file.id}?alt=media`, { headers });
      if (!res.ok) throw new Error(`Google Drive download failed (${res.status})`);
      return Buffer.from(await res.arrayBuffer());
    },

    async deleteVaultShards(vaultId) {
      const headers = await authHeaders();
      const files = await this.listVaultShards(vaultId);
      await Promise.all(
        files.map((f) => fetchImpl(`https://www.googleapis.com/drive/v3/files/${f.id}`, { method: 'DELETE', headers }))
      );
      return files.length;
    },
  };
}
