// Makes every size of the photos and icons the website needs. Run it after one was added or changed:
//   npm install && npm run photos
//
// house/photos   this guesthouse. The settings name them by their file name, without .jpg
// house/share    what a chat shows with a shared link, 1200 x 630
// house/*.svg    the mark on every page and the icon in the browser
// software       screens for the page about the software
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const OUT = "public/photos";
fs.rmSync("public", { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const list = {};
const filesIn = (folder) => fs.readdirSync(folder).sort().map((file) => path.join(folder, file));

async function sizesOf(file) {
  const name = path.parse(file).name;
  const screen = file.startsWith("software"); // letters have to stay sharp
  const original = fs.readFileSync(file);
  const { width, height } = await sharp(original).metadata();
  const widths = [480, 800, 1200, 1680].filter((size) => size < width * 0.9).concat(width);
  for (const size of widths) {
    const image = sharp(original).resize({ width: size });
    await image.clone().avif({ quality: screen ? 62 : 56, effort: 5 }).toFile(`${OUT}/${name}-${size}.avif`);
    await image.clone().webp({ quality: screen ? 86 : 78, effort: 6 }).toFile(`${OUT}/${name}-${size}.webp`);
  }
  // For browsers that know neither.
  await sharp(original).resize({ width: Math.min(width, 800) }).flatten({ background: "#fff" }).jpeg({ quality: 78, progressive: true }).toFile(`${OUT}/${name}.jpg`);
  list[name] = { width, height, widths, v: createHash("sha1").update(original).digest("hex").slice(0, 8) };
}

const photos = [...filesIn("house/photos"), ...filesIn("software")];
const waiting = [...photos];
await Promise.all([1, 2, 3, 4].map(async () => { while (waiting.length) await sizesOf(waiting.shift()); }));
fs.writeFileSync("src/photos.json", `${JSON.stringify(Object.fromEntries(Object.entries(list).sort()), null, 1)}\n`);

for (const file of filesIn("house/share")) await sharp(file).resize(1200, 630).jpeg({ quality: 82, progressive: true }).toFile(`public/${path.parse(file).name}.jpg`);

// The icon in the browser, on an iPhone's home screen, and for browsers that only know .ico
const icon = (size) => sharp("house/icon.svg", { density: 600 }).resize(size).png();
fs.copyFileSync("house/icon.svg", "public/icon.svg");
await icon(180).flatten({ background: "#111D5E" }).toFile("public/apple-touch-icon.png");
const small = await icon(32).toBuffer();
const head = Buffer.alloc(22);
[[2, 1], [4, 1], [10, 1], [12, 32]].forEach(([at, value]) => head.writeUInt16LE(value, at));
head.writeUInt8(32, 6);
head.writeUInt8(32, 7);
head.writeUInt32LE(small.length, 14);
head.writeUInt32LE(22, 18);
fs.writeFileSync("public/favicon.ico", Buffer.concat([head, small]));

// The mark for emails, twice as big for sharp screens.
await sharp("house/flag.svg", { density: 300 }).resize({ height: 228 }).png().toFile("public/mark.png");

const size = fs.readdirSync(OUT).reduce((sum, file) => sum + fs.statSync(`${OUT}/${file}`).size, 0);
console.log(`${photos.length} photos in ${fs.readdirSync(OUT).length} files, ${Math.round(size / 1024)} KB`);
