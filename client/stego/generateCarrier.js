export async function generateCarrierBlob(width = 128, height = 128) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const imageData = ctx.createImageData(width, height);
  const bytes = new Uint8Array(width * height * 4);
  globalThis.crypto.getRandomValues(bytes);
  for (let i = 3; i < bytes.length; i += 4) bytes[i] = 255;
  imageData.data.set(bytes);
  ctx.putImageData(imageData, 0, 0);
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}
