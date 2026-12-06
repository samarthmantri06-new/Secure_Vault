export function embedBitsInRgba(rgbaPixels, bits) {
  const rgbCapacity = Math.floor(rgbaPixels.length / 4) * 3;
  if (bits.length > rgbCapacity) {
    throw new Error(`Carrier image too small: need ${bits.length} bits, have ${rgbCapacity}`);
  }
  let bitIdx = 0;
  for (let px = 0; px < rgbaPixels.length && bitIdx < bits.length; px++) {
    if (px % 4 === 3) continue; // Preserve alpha channel
    rgbaPixels[px] = (rgbaPixels[px] & 0xfe) | (bits[bitIdx] & 1);
    bitIdx++;
  }
  return rgbaPixels;
}
