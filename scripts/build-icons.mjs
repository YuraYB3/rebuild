// Draws the app icons from the logo. Run it again only when the logo changes.
import { mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";

const bricks = [[3, 21, "#5a8ee0"], [17, 21, "#23805e"], [10, 12.5, "#d9738f"], [17, 4, "#cf8f2a"]];
const svg = ({ inset, radius }) => {
  const s = 32 / (1 - inset * 2);
  const o = (s - 32) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-o} ${-o} ${s} ${s}"><rect x="${-o}" y="${-o}" width="${s}" height="${s}" rx="${radius * s}" fill="#171716"/>${bricks.map(([x, y, c]) => `<rect x="${x}" y="${y}" width="12" height="7" rx="1.5" fill="${c}"/>`).join("")}</svg>`;
};
const png = (opts, size) => sharp(Buffer.from(svg(opts)), { density: 1200 }).resize(size, size).png().toBuffer();

await mkdir("public/icons", { recursive: true });
await writeFile("public/icons/icon-192.png", await png({ inset: 0.17, radius: 0.2 }, 192));
await writeFile("public/icons/icon-512.png", await png({ inset: 0.17, radius: 0.2 }, 512));
await writeFile("public/icons/icon-maskable-512.png", await png({ inset: 0.24, radius: 0 }, 512));
await writeFile("src/app/apple-icon.png", await png({ inset: 0.18, radius: 0 }, 180));
await writeFile("src/app/icon.svg", svg({ inset: 0.1, radius: 0.18 }));
