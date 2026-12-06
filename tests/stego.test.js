import test from 'node:test';
import assert from 'node:assert/strict';
import { splitSecret } from '../client/shamir/splitSecret.js';
import { combineShares } from '../client/shamir/combineShares.js';
import { encodeStegoFrame } from '../client/stego/frameEncode.js';
import { bytesToBits } from '../client/stego/bytesToBits.js';
import { embedBitsInRgba } from '../client/stego/lsbEmbed.js';
import { extractFrameFromRgba } from '../client/stego/extractFrameFromRgba.js';

test('Stego frame embeds into RGBA pixels, preserves alpha, and detects corruption', () => {
  const secret = globalThis.crypto.getRandomValues(new Uint8Array(32));
  const shares = splitSecret(secret, 3, 5);

  // Create 5 fake 32x32 RGBA carrier images (32*32*4 = 4096 bytes each)
  const carriers = shares.map((share) => {
    const rgba = new Uint8ClampedArray(32 * 32 * 4).fill(200);
    const frame = encodeStegoFrame(share.index, share.data);
    embedBitsInRgba(rgba, bytesToBits(frame));
    // Alpha channel at index 3 must remain untouched
    assert.equal(rgba[3], 200);
    return rgba;
  });

  // Corrupt carrier #0 (share 1)
  carriers[0][100] ^= 0x01;
  assert.throws(() => extractFrameFromRgba(carriers[0]), /CRC32 mismatch/);

  // Recover using carriers #1, #2, #3 (shares 2, 3, 4)
  const validFrames = [carriers[1], carriers[2], carriers[3]].map(extractFrameFromRgba);
  const recovered = combineShares(validFrames);
  assert.deepEqual(recovered, secret);
});
