import { initNavAuth } from './navAuth.js';
import { getProfile } from '../api/historyApi.js';

await initNavAuth({ requireLogin: true });

const data = await getProfile();
document.getElementById('profile-username').textContent = data.username;
document.getElementById('enc-count').textContent = data.encryptCount;
document.getElementById('dec-count').textContent = data.decryptCount;

const recentEl = document.getElementById('recent-list');
recentEl.innerHTML = data.recent.length
  ? data.recent.map((r) => `<li>[${r.action}] ${r.filename} (${r.vault_id})</li>`).join('')
  : '<li>No recent operations.</li>';
