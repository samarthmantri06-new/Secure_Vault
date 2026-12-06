import { apiFetch } from './httpClient.js';

export function listAllowedUsers(vaultId) {
  return apiFetch(`/api/vaults/${encodeURIComponent(vaultId)}/access`);
}

export function grantAccess(vaultId, username) {
  return apiFetch(`/api/vaults/${encodeURIComponent(vaultId)}/access`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username }),
  });
}

export function revokeAccess(vaultId, userId) {
  return apiFetch(`/api/vaults/${encodeURIComponent(vaultId)}/access/${userId}`, {
    method: 'DELETE',
  });
}
