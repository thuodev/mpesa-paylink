import { mkdirSync } from "node:fs";
import sharp from "sharp";

mkdirSync("public/icons", { recursive: true });

const sizes = [
  ["icon-192.png", 192],
  ["icon-512.png", 512],
  ["apple-touch-icon.png", 180],
];

for (const [name, size] of sizes) {
  await sharp("public/icon.svg", { density: 384 })
    .resize(size, size)
    .png()
    .toFile(`public/icons/${name}`);
  console.log("made", name);
}
