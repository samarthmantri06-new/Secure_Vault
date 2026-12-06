const decoder = new TextDecoder();

export function unpackPayload(payloadBytes) {
  if (payloadBytes.length < 4) throw new Error('Invalid decrypted payload');
  const metaLen = new DataView(payloadBytes.buffer, payloadBytes.byteOffset, 4).getUint32(0, false);
  if (4 + metaLen > payloadBytes.length) throw new Error('Corrupted payload metadata');
  const metaJson = decoder.decode(payloadBytes.subarray(4, 4 + metaLen));
  const { name, type } = JSON.parse(metaJson);
  const data = payloadBytes.subarray(4 + metaLen);
  return { name, type, data };
}
