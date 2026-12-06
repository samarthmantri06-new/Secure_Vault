import test from 'node:test';
import assert from 'node:assert/strict';
import { isValidUsername } from '../server/validators/usernameValidator.js';
import { isValidPassword } from '../server/validators/passwordValidator.js';
import { hashPassword } from '../server/auth/hashPassword.js';
import { verifyPassword } from '../server/auth/verifyPassword.js';

test('Username and password validators enforce rules', () => {
  assert.equal(isValidUsername('alice_01'), true);
  assert.equal(isValidUsername('ab'), false);
  assert.equal(isValidUsername('bad user!'), false);

  assert.equal(isValidPassword('StrongPass1!'), true);
  assert.equal(isValidPassword('weak1!'), false);
  assert.equal(isValidPassword('nouppercase1!'), false);
});

test('scrypt hashPassword and verifyPassword work', async () => {
  const hash = await hashPassword('StrongPass1!');
  assert.equal(await verifyPassword('StrongPass1!', hash), true);
  assert.equal(await verifyPassword('WrongPass1!', hash), false);
});
