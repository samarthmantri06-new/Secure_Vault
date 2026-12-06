import { apiFetch } from './httpClient.js';

export async function fetchRandomCarriers() {
  const data = await apiFetch('/api/carriers/random');
  return data.carriers || [];
}

export function uploadShards(vaultId, label, shardBlobs) {
  const form = new FormData();
  form.append('vaultId', vaultId);
  form.append('label', label);
  shardBlobs.forEach((blob, idx) => {
    form.append('shards', blob, `k${idx + 1}.png`);
  });
  return apiFetch('/api/shards', { method: 'POST', body: form });
}

export function fetchShards(vaultId) {
  return apiFetch(`/api/shards/${encodeURIComponent(vaultId)}`);
}

export function listVaults() {
  return apiFetch('/api/vaults');
}

export function deleteVault(vaultId) {
  return apiFetch(`/api/vaults/${encodeURIComponent(vaultId)}`, { method: 'DELETE' });
}
