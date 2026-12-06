import test from 'node:test';
import assert from 'node:assert/strict';
import { splitSecret } from '../client/shamir/splitSecret.js';
import { combineShares } from '../client/shamir/combineShares.js';

test('3-of-5 Shamir recovers exact secret from all 10 3-share combinations', () => {
  const secret = globalThis.crypto.getRandomValues(new Uint8Array(32));
  const shares = splitSecret(secret, 3, 5);
  assert.equal(shares.length, 5);

  let combos = 0;
  for (let i = 0; i < 5; i++) {
    for (let j = i + 1; j < 5; j++) {
      for (let k = j + 1; k < 5; k++) {
        const recovered = combineShares([shares[i], shares[j], shares[k]]);
        assert.deepEqual(recovered, secret);
        combos++;
      }
    }
  }
  assert.equal(combos, 10);
});

test('2-of-5 Shamir does NOT recover the secret', () => {
  const secret = globalThis.crypto.getRandomValues(new Uint8Array(32));
  const shares = splitSecret(secret, 3, 5);
  const wrong = combineShares([shares[0], shares[1]]);
  assert.notDeepEqual(wrong, secret);
});
