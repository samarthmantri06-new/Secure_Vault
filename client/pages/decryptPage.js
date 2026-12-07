import { initNavAuth } from './navAuth.js';
import { createFileQueue } from './fileQueue.js';
import { decryptFileInBrowser } from '../flows/decryptFlow.js';

await initNavAuth({ requireLogin: true });

const form = document.getElementById('decryptForm');
const input = document.getElementById('fileInput');
const stageEl = document.getElementById('stage-line');
const listEl = document.getElementById('file-list');
const queue = createFileQueue(input, listEl);

form?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const files = queue.getFiles();
  if (!files.length) {
    stageEl.textContent = 'Please select at least one .enc file.';
    return;
  }
  try {
    for (let i = 0; i < files.length; i++) {
      await decryptFileInBrowser(files[i], (msg) => {
        stageEl.textContent = `[${i + 1}/${files.length}] ${msg}`;
      });
      if (i < files.length - 1) await new Promise((r) => setTimeout(r, 300));
    }
    stageEl.textContent = `Restored ${files.length} file(s).`;
    queue.clear();
  } catch (err) {
    stageEl.textContent = `Error: ${err.message}`;
  }
});
