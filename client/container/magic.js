export const CONTAINER_MAGIC = new Uint8Array([0x53, 0x56, 0x4c, 0x54]); // "SVLT"
export const CONTAINER_VERSION = 1;
export const HEADER_PREFIX_BYTES = 9; // 4B magic + 1B version + 4B headerLen
