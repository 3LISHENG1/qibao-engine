'use strict';
/* 生成插件图标（无第三方依赖） */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const t = Buffer.from(type, 'ascii');
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crc]);
}
function encodePNG(w, h, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

// 闪电多边形（0..100 坐标）
const BOLT = [[58, 4], [22, 56], [46, 56], [34, 96], [80, 40], [53, 40], [68, 4]];

function inPoly(px, py, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
    if (((yi > py) !== (yj > py)) && (px < ((xj - xi) * (py - yi)) / (yj - yi) + xi)) inside = !inside;
  }
  return inside;
}
function inRoundRect(px, py, size) {
  const r = size * 0.24;
  const x0 = 0, y0 = 0, x1 = size, y1 = size;
  if (px < x0 + r && py < y0 + r) return (px - (x0 + r)) ** 2 + (py - (y0 + r)) ** 2 <= r * r;
  if (px > x1 - r && py < y0 + r) return (px - (x1 - r)) ** 2 + (py - (y0 + r)) ** 2 <= r * r;
  if (px < x0 + r && py > y1 - r) return (px - (x0 + r)) ** 2 + (py - (y1 - r)) ** 2 <= r * r;
  if (px > x1 - r && py > y1 - r) return (px - (x1 - r)) ** 2 + (py - (y1 - r)) ** 2 <= r * r;
  return px >= x0 && px <= x1 && py >= y0 && py <= y1;
}
function lerp(a, b, t) { return a + (b - a) * t; }

function make(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const SS = 3;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let rSum = 0, gSum = 0, bSum = 0, aSum = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const px = x + (sx + 0.5) / SS;
          const py = y + (sy + 0.5) / SS;
          if (!inRoundRect(px, py, size)) continue;
          // 背景竖直渐变 #2563eb -> #3b82f6
          const t = py / size;
          let r = lerp(0x25, 0x3b, t), g = lerp(0x63, 0x82, t), b = lerp(0xeb, 0xf6, t);
          // 闪电
          const bx = (px / size) * 100, by = (py / size) * 100;
          if (inPoly(bx, by, BOLT)) { r = 255; g = 255; b = 255; }
          rSum += r; gSum += g; bSum += b; aSum += 255;
        }
      }
      const n = SS * SS;
      const i = (y * size + x) * 4;
      rgba[i] = Math.round(rSum / n);
      rgba[i + 1] = Math.round(gSum / n);
      rgba[i + 2] = Math.round(bSum / n);
      rgba[i + 3] = Math.round(aSum / n);
    }
  }
  return encodePNG(size, size, rgba);
}

const outDir = path.join(__dirname, 'icons');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir);
for (const s of [16, 48, 128]) {
  fs.writeFileSync(path.join(outDir, `icon${s}.png`), make(s));
  console.log('icon' + s + '.png written');
}
