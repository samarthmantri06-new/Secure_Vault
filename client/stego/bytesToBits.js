export function bytesToBits(bytes) {
  const bits = new Uint8Array(bytes.length * 8);
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    for (let bit = 0; bit < 8; bit++) {
      bits[i * 8 + bit] = (b >> (7 - bit)) & 1;
    }
  }
  return bits;
}
