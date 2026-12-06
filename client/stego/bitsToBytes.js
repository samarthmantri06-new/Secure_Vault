export function bitsToBytes(bits) {
  const byteCount = Math.floor(bits.length / 8);
  const bytes = new Uint8Array(byteCount);
  for (let i = 0; i < byteCount; i++) {
    let val = 0;
    for (let bit = 0; bit < 8; bit++) {
      val = (val << 1) | (bits[i * 8 + bit] & 1);
    }
    bytes[i] = val;
  }
  return bytes;
}
