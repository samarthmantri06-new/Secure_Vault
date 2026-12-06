import fs from 'node:fs/promises';
import path from 'node:path';

export async function pickRandomCarriers(photosDir, count = 5) {
  try {
    const entries = await fs.readdir(photosDir);
    const pngs = entries.filter((f) => f.toLowerCase().endsWith('.png'));
    if (pngs.length < count) return [];

    // Fisher-Yates shuffle copy
    const shuffled = [...pngs];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    const chosen = shuffled.slice(0, count);
    return Promise.all(
      chosen.map(async (name) => {
        const buf = await fs.readFile(path.join(photosDir, name));
        return buf.toString('base64');
      })
    );
  } catch {
    return [];
  }
}
