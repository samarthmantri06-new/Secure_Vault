import { lagrangeAtZero } from './lagrangeAtZero.js';

export function combineShares(shares) {
  if (!Array.isArray(shares) || shares.length < 2) {
    throw new Error('Need at least 2 shares to reconstruct');
  }
  const len = shares[0].data.length;
  const seen = new Set();
  for (const share of shares) {
    if (share.data.length !== len) {
      throw new Error('Share length mismatch');
    }
    if (seen.has(share.index)) {
      throw new Error(`Duplicate share index: ${share.index}`);
    }
    seen.add(share.index);
  }

  const secret = new Uint8Array(len);
  for (let byteIdx = 0; byteIdx < len; byteIdx++) {
    const points = shares.map((s) => [s.index, s.data[byteIdx]]);
    secret[byteIdx] = lagrangeAtZero(points);
  }
  return secret;
}
