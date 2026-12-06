import { apiFetch } from './httpClient.js';

export function getHistory() {
  return apiFetch('/api/history');
}

export function recordDecrypt(vaultId, filename) {
  return apiFetch('/api/history/decrypt', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ vaultId, filename }),
  });
}

export function getProfile() {
  return apiFetch('/api/profile');
}
