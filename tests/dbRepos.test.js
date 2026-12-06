import test from 'node:test';
import assert from 'node:assert/strict';
import { createUserRepo } from '../server/db/userRepo.js';
import { createVaultRepo } from '../server/db/vaultRepo.js';
import { createAccessRepo } from '../server/db/accessRepo.js';
import { createHistoryRepo } from '../server/db/historyRepo.js';

function createSpyPool(rows = []) {
  const calls = [];
  return {
    calls,
    async query(sql, params) {
      calls.push({ sql, params });
      return { rows, rowCount: rows.length };
    },
  };
}

test('PostgreSQL repositories issue parameterized SQL queries', async () => {
  const pool = createSpyPool([{ id: 1, username: 'alice', encrypt_count: 2, decrypt_count: 1 }]);
  const users = createUserRepo(pool);
  const vaults = createVaultRepo(pool);
  const access = createAccessRepo(pool);
  const history = createHistoryRepo(pool);

  await users.createUser('alice', 'salt:hash');
  await vaults.createVault('550e8400-e29b-41d4-a716-446655440000', 1, 'notes.txt');
  await access.grantAccess('550e8400-e29b-41d4-a716-446655440000', 2, 1);
  await access.canUserAccessVault('550e8400-e29b-41d4-a716-446655440000', 2);
  await access.revokeAccess('550e8400-e29b-41d4-a716-446655440000', 2);
  await history.countByAction(1);

  assert.equal(pool.calls.length, 6);
  for (const call of pool.calls) {
    assert.ok(Array.isArray(call.params));
    assert.match(call.sql, /\$1/);
  }
});
