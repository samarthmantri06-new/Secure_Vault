import { initNavAuth } from './navAuth.js';
import { listVaults, deleteVault } from '../api/vaultApi.js';
import { listAllowedUsers, grantAccess, revokeAccess } from '../api/accessApi.js';

await initNavAuth({ requireLogin: true });

const container = document.getElementById('vaults-list');
const statusEl = document.getElementById('vaults-status');

async function renderVaults() {
  const { vaults } = await listVaults();
  if (!vaults.length) {
    container.innerHTML = '<p>No vaults yet. Encrypt a file to create one.</p>';
    return;
  }

  container.innerHTML = '';
  for (const v of vaults) {
    const { allowedUsers } = await listAllowedUsers(v.vault_id);
    const card = document.createElement('div');
    card.className = 'vault-card';
    card.innerHTML = `
      <div class="vault-card-head">
        <div>
          <strong>${v.label || 'Unnamed file'}</strong>
          <div class="vault-id-mono">${v.vault_id}</div>
        </div>
        <button class="btn-danger delete-vault-btn" data-id="${v.vault_id}" type="button">Delete Vault</button>
      </div>
      <div class="allowlist-box">
        <h4>Allowlist</h4>
        <ul class="allowlist-users">
          ${
            allowedUsers.length
              ? allowedUsers
                  .map(
                    (u) => `<li><span>${u.username}</span> <button class="revoke-btn" data-vault="${v.vault_id}" data-user="${u.user_id}" type="button">Disallow</button></li>`
                  )
                  .join('')
              : '<li class="muted">Only you (owner)</li>'
          }
        </ul>
        <form class="grant-form" data-vault="${v.vault_id}">
          <input type="text" name="username" placeholder="Username to allow" required>
          <button type="submit">Allow</button>
        </form>
      </div>
    `;
    container.appendChild(card);
  }
}

container?.addEventListener('click', async (e) => {
  const delBtn = e.target.closest('.delete-vault-btn');
  if (delBtn) {
    const vaultId = delBtn.dataset.id;
    try {
      await deleteVault(vaultId);
      statusEl.textContent = `Deleted vault ${vaultId} and its 5 shards.`;
      await renderVaults();
    } catch (err) {
      statusEl.textContent = `Error: ${err.message}`;
    }
    return;
  }

  const revokeBtn = e.target.closest('.revoke-btn');
  if (revokeBtn) {
    try {
      await revokeAccess(revokeBtn.dataset.vault, revokeBtn.dataset.user);
      statusEl.textContent = 'User disallowed.';
      await renderVaults();
    } catch (err) {
      statusEl.textContent = `Error: ${err.message}`;
    }
  }
});

container?.addEventListener('submit', async (e) => {
  const form = e.target.closest('.grant-form');
  if (!form) return;
  e.preventDefault();
  try {
    await grantAccess(form.dataset.vault, form.username.value);
    statusEl.textContent = `Allowed ${form.username.value}.`;
    await renderVaults();
  } catch (err) {
    statusEl.textContent = `Error: ${err.message}`;
  }
});

renderVaults().catch((err) => {
  statusEl.textContent = `Error: ${err.message}`;
});
