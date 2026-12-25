import { closeSync, fstatSync, openSync, readdirSync, readSync, writeSync } from 'node:fs';

export function squeezeInPlace(buf: Uint8Array, total: number): number {
  let r = 0;
  let w = 0;
  let mode = 0; // 0 = line start, 1 = inside word, 2 = pending space
  while (r < total) {
    let b = buf[r]!;
    if (mode === 1) {
      if (b > 32) {
        if (w === r) {
          do {
            r++;
            if (r >= total) return r;
            b = buf[r]!;
          } while (b > 32);
          w = r;
        } else {
          do {
            buf[w++] = b;
            r++;
            if (r >= total) return w;
            b = buf[r]!;
          } while (b > 32);
        }
      }
      if (b === 32 || b === 9) {
        mode = 2;
        r++;
      } else if (b === 10) {
        buf[w++] = 10;
        mode = 0;
        r++;
      } else {
        buf[w++] = b;
        r++;
      }
    } else if (mode === 2) {
      while (b === 32 || b === 9) {
        r++;
        if (r >= total) return w;
        b = buf[r]!;
      }
      if (b === 10) {
        buf[w++] = 10;
        mode = 0;
        r++;
      } else {
        buf[w] = 32;
        buf[w + 1] = b;
        w += 2;
        mode = 1;
        r++;
      }
    } else {
      while (b === 32 || b === 9) {
        r++;
        if (r >= total) return w;
        b = buf[r]!;
      }
      if (b === 10) {
        buf[w++] = 10;
        r++;
      } else {
        buf[w++] = b;
        mode = 1;
        r++;
      }
    }
  }
  return w;
}

const warm = new Uint8Array(4096);
const seed = [32, 9, 65, 66, 32, 9, 11, 67, 32, 10, 9, 10, 68];
for (let i = 0; i < 4096; i++) warm[i] = seed[i % 13]!;
squeezeInPlace(warm, 4096);

const inDir = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
for (const entry of readdirSync(inDir)) {
  if (!entry.endsWith('.in')) continue;
  const rfd = openSync(`${inDir}/${entry}`, 'r');
  const len = fstatSync(rfd).size;
  const slab = Buffer.allocUnsafeSlow(len);
  let off = 0;
  while (off < len) off += readSync(rfd, slab, off, len - off, null);
  closeSync(rfd);
  const kept = squeezeInPlace(slab, len);
  const wfd = openSync(`${outDir}/${entry.slice(0, -3)}.out`, 'w');
  let woff = 0;
  while (woff < kept) woff += writeSync(wfd, slab, woff, kept - woff);
  closeSync(wfd);
}
