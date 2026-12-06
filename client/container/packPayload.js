const encoder = new TextEncoder();

export function packPayload(originalName, mimeType, fileBytes) {
  const meta = encoder.encode(
    JSON.stringify({
      name: originalName || 'restored_file',
      type: mimeType || 'application/octet-stream',
    })
  );
  const out = new Uint8Array(4 + meta.length + fileBytes.length);
  new DataView(out.buffer).setUint32(0, meta.length, false);
  out.set(meta, 4);
  out.set(fileBytes, 4 + meta.length);
  return out;
}
