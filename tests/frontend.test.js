import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../server/app.js';

test('Frontend pages, client ES modules, and static CSS are served', async () => {
  const noop = new Proxy({}, { get: () => async () => null });
  const app = createApp({
    config: { sessionSecret: 'test-secret', nodeEnv: 'test', photosDir: 'photos' },
    userRepo: noop,
    vaultRepo: noop,
    accessRepo: noop,
    historyRepo: noop,
    nodeRouter: noop,
  });

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    for (const p of ['/', '/vaults.html', '/encrypt.html', '/decrypt.html', '/client/flows/encryptFlow.js', '/styles/tokens.css', '/styles/components.css']) {
      const res = await fetch(`${baseUrl}${p}`);
      assert.equal(res.status, 200, `Expected 200 for ${p}`);
    }
  } finally {
    server.close();
  }
});
