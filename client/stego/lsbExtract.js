export function extractBitsFromRgba(rgbaPixels, bitCount) {
  const rgbCapacity = Math.floor(rgbaPixels.length / 4) * 3;
  if (bitCount > rgbCapacity) {
    throw new Error(`Carrier image too small for ${bitCount} bits`);
  }
  const bits = new Uint8Array(bitCount);
  let bitIdx = 0;
  for (let px = 0; px < rgbaPixels.length && bitIdx < bitCount; px++) {
    if (px % 4 === 3) continue; // Skip alpha channel
    bits[bitIdx] = rgbaPixels[px] & 1;
    bitIdx++;
  }
  return bits;
}
