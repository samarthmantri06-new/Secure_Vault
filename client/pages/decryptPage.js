import { initNavAuth } from './navAuth.js';
import { decryptFileInBrowser } from '../flows/decryptFlow.js';

await initNavAuth({ requireLogin: true });

const form = document.getElementById('decryptForm');
const input = document.getElementById('fileInput');
const stageEl = document.getElementById('stage-line');
const listEl = document.getElementById('file-list');

input?.addEventListener('change', () => {
  listEl.innerHTML = Array.from(input.files).map((f) => `<div>${f.name} (${f.size} bytes)</div>`).join('');
});

form?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const files = Array.from(input.files || []);
  if (!files.length) return;
  try {
    for (const file of files) {
      await decryptFileInBrowser(file, (msg) => {
        stageEl.textContent = msg;
      });
    }
  } catch (err) {
    stageEl.textContent = `Error: ${err.message}`;
  }
});
