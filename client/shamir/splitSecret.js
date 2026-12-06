import { evalPoly } from './evalPoly.js';

export function splitSecret(secretBytes, threshold = 3, total = 5) {
  if (threshold < 2 || threshold > total || total > 255) {
    throw new Error('Invalid Shamir threshold/total parameters');
  }
  const shares = Array.from({ length: total }, (_, idx) => ({
    index: idx + 1,
    data: new Uint8Array(secretBytes.length),
  }));

  const randomCoeffs = new Uint8Array(threshold - 1);
  for (let byteIdx = 0; byteIdx < secretBytes.length; byteIdx++) {
    globalThis.crypto.getRandomValues(randomCoeffs);
    const coeffs = [secretBytes[byteIdx], ...randomCoeffs];
    for (let s = 0; s < total; s++) {
      shares[s].data[byteIdx] = evalPoly(coeffs, s + 1);
    }
  }
  return shares;
}
