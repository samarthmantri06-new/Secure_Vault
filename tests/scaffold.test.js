import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('Phase 1: package.json uses ESM and defines test script', () => {
  const pkg = JSON.parse(fs.readFileSync(path.resolve('package.json'), 'utf8'));
  assert.equal(pkg.type, 'module');
  assert.ok(pkg.scripts.test);
});

test('Phase 1: .env.example defaults STORAGE_MODE to local and uses placeholders', () => {
  const envExample = fs.readFileSync(path.resolve('.env.example'), 'utf8');
  assert.match(envExample, /STORAGE_MODE=local/);
  assert.match(envExample, /DATABASE_URL=postgres:\/\//);
  assert.match(envExample, /SESSION_SECRET=replace_with_/);
});
