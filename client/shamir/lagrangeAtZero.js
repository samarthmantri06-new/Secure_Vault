import { gfAdd, gfMul, gfDiv } from './gf256.js';

export function lagrangeAtZero(points) {
  let secret = 0;
  for (let i = 0; i < points.length; i++) {
    const [xi, yi] = points[i];
    let num = 1;
    let den = 1;
    for (let j = 0; j < points.length; j++) {
      if (i === j) continue;
      const xj = points[j][0];
      num = gfMul(num, xj);
      den = gfMul(den, gfAdd(xi, xj));
    }
    secret = gfAdd(secret, gfMul(yi, gfDiv(num, den)));
  }
  return secret;
}
