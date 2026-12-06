import { initNavAuth } from './navAuth.js';
import { getHistory } from '../api/historyApi.js';

await initNavAuth({ requireLogin: true });

const tbody = document.getElementById('history-body');
const { history } = await getHistory();

if (!history.length) {
  tbody.innerHTML = '<tr><td colspan="4">No activity recorded yet.</td></tr>';
} else {
  tbody.innerHTML = history
    .map(
      (item) => `
      <tr>
        <td>${item.action}</td>
        <td>${item.filename}</td>
        <td><code>${item.vault_id}</code></td>
        <td>${new Date(item.created_at).toLocaleString()}</td>
      </tr>`
    )
    .join('');
}
