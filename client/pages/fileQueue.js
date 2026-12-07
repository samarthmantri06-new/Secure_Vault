export function createFileQueue(inputEl, listEl) {
  let files = [];

  function render() {
    if (!files.length) {
      listEl.innerHTML = '<div class="muted">No files queued yet.</div>';
      return;
    }
    listEl.innerHTML = files
      .map(
        (f, idx) => `
        <div class="queue-item">
          <span>${f.name} <small class="muted">(${f.size} bytes)</small></span>
          <button type="button" class="revoke-btn queue-remove" data-idx="${idx}">Remove</button>
        </div>`
      )
      .join('');
  }

  inputEl?.addEventListener('change', () => {
    for (const f of Array.from(inputEl.files || [])) {
      const dup = files.some((x) => x.name === f.name && x.size === f.size && x.lastModified === f.lastModified);
      if (!dup) files.push(f);
    }
    inputEl.value = '';
    render();
  });

  listEl?.addEventListener('click', (e) => {
    const btn = e.target.closest('.queue-remove');
    if (!btn) return;
    files.splice(Number(btn.dataset.idx), 1);
    render();
  });

  render();
  return {
    getFiles: () => [...files],
    clear: () => {
      files = [];
      render();
    },
  };
}
