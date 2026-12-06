// GF(256) arithmetic using AES irreducible polynomial x^8 + x^4 + x^3 + x + 1 (0x11b)
// and primitive generator 0x03 (order 255).
const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);

let x = 1;
for (let i = 0; i < 255; i++) {
  EXP[i] = x;
  EXP[i + 255] = x;
  LOG[x] = i;
  // Multiply x by 0x03 = (x << 1) ^ x in GF(256)
  const hi = x & 0x80;
  let x2 = (x << 1) & 0xff;
  if (hi) x2 ^= 0x1b;
  x = x2 ^ x;
}

export function gfAdd(a, b) {
  return a ^ b;
}

export function gfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return EXP[LOG[a] + LOG[b]];
}

export function gfDiv(a, b) {
  if (b === 0) throw new Error('Division by zero in GF(256)');
  if (a === 0) return 0;
  return EXP[(LOG[a] - LOG[b] + 255) % 255];
}
