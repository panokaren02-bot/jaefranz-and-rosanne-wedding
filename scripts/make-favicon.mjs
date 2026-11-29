// Builds the favicon set from public/monogram/monogram-new.png on a sunrise gradient.
// Run: node scripts/make-favicon.mjs
import sharp from 'sharp';
import fs from 'fs';

const MONO = 'public/monogram/monogram-new.png';
const CREAM = { r: 255, g: 244, b: 230 };

// sunrise tile: burnt-coral sky fading to a golden glow on the horizon
const bg = (size, radius) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#8e3d31"/><stop offset=".55" stop-color="#b9553c"/><stop offset="1" stop-color="#e08a4f"/>
    </linearGradient>
    <radialGradient id="sun" cx=".5" cy="1.02" r=".62">
      <stop offset="0" stop-color="#ffd38c" stop-opacity=".85"/><stop offset=".45" stop-color="#f2a35e" stop-opacity=".35"/>
      <stop offset="1" stop-color="#f2a35e" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${size}" height="${size}" rx="${radius}" fill="url(#sky)"/>
  <rect width="${size}" height="${size}" rx="${radius}" fill="url(#sun)"/>
</svg>`);

// cream monogram, `fill` = share of the tile width it takes; `bold` thickens hairlines for tiny sizes
async function mono(size, fill, bold = 0) {
  const w = Math.round(size * fill);
  let a = await sharp(MONO).trim().resize({ width: w, height: w, fit: 'inside' })
    .extractChannel('alpha').raw().toBuffer({ resolveWithObject: true });
  if (bold) {
    const raw = { width: a.info.width, height: a.info.height, channels: 1 };
    a = await sharp(a.data, { raw }).blur(bold).linear(4, -40).extractChannel(0).raw().toBuffer({ resolveWithObject: true });
  }
  const { width, height } = a.info;
  const rgba = Buffer.alloc(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    rgba[i * 4] = CREAM.r; rgba[i * 4 + 1] = CREAM.g; rgba[i * 4 + 2] = CREAM.b; rgba[i * 4 + 3] = a.data[i];
  }
  return { buf: await sharp(rgba, { raw: { width, height, channels: 4 } }).png().toBuffer(), width, height };
}

async function icon(size, { radius = 0, fill = 0.62, bold = 0 } = {}) {
  const m = await mono(size, fill, bold);
  return sharp(bg(size, radius))
    .composite([{ input: m.buf, left: Math.round((size - m.width) / 2), top: Math.round((size - m.height) / 2) }])
    .png().toBuffer();
}

// .ico holding PNG images
function ico(pngs) {
  const head = Buffer.alloc(6 + pngs.length * 16);
  head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(pngs.length, 4);
  let offset = head.length;
  pngs.forEach(([size, buf], i) => {
    const o = 6 + i * 16;
    head.writeUInt8(size >= 256 ? 0 : size, o); head.writeUInt8(size >= 256 ? 0 : size, o + 1);
    head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6);
    head.writeUInt32LE(buf.length, o + 8); head.writeUInt32LE(offset, o + 12);
    offset += buf.length;
  });
  return Buffer.concat([head, ...pngs.map((p) => p[1])]);
}

const write = (f, b) => { fs.writeFileSync(f, b); console.log(f, Math.round(b.length / 1024) + 'K'); };

write('app/icon.png', await icon(512, { radius: 112 }));                    // browsers, "any"
write('app/apple-icon.png', await icon(180, { fill: 0.6 }));                // iOS rounds the corners itself
write('public/icon-192.png', await icon(192, { fill: 0.52 }));              // maskable: full bleed, inside the safe zone
write('public/icon-512.png', await icon(512, { fill: 0.52 }));
write('app/favicon.ico', ico([
  [16, await icon(16, { radius: 3, fill: 0.86, bold: 0.6 })],
  [32, await icon(32, { radius: 6, fill: 0.82, bold: 0.7 })],
  [48, await icon(48, { radius: 9, fill: 0.78, bold: 0.6 })],
]));
