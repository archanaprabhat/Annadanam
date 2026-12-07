import { mkdirSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const outDir = join(process.cwd(), "public", "icons");
mkdirSync(outDir, { recursive: true });

function iconSvg(size: number, maskable: boolean): string {
  const scale = maskable ? 0.58 : 0.7;
  const bowlWidth = size * scale;
  const x = (size - bowlWidth) / 2;
  const y = size * (maskable ? 0.46 : 0.43);
  const radius = maskable ? 0 : size * 0.22;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <rect width="${size}" height="${size}" rx="${radius}" fill="#B45309"/>
    <g fill="none" stroke="#FFFFFF" stroke-linecap="round" stroke-linejoin="round">
      <path d="M${x} ${y} h${bowlWidth} a${bowlWidth / 2} ${bowlWidth / 2} 0 0 1 -${bowlWidth} 0 Z" fill="#FFFFFF" stroke="none" opacity="0.97"/>
      <path d="M${x + bowlWidth * 0.18} ${y - size * 0.05} c0 -${size * 0.045} ${size * 0.03} -${size * 0.06} ${size * 0.03} -${size * 0.1}" stroke="#B45309" stroke-width="${size * 0.025}"/>
      <path d="M${x + bowlWidth * 0.5} ${y - size * 0.05} c0 -${size * 0.045} ${size * 0.03} -${size * 0.06} ${size * 0.03} -${size * 0.1}" stroke="#B45309" stroke-width="${size * 0.025}"/>
      <path d="M${x + bowlWidth * 0.82} ${y - size * 0.05} c0 -${size * 0.045} ${size * 0.03} -${size * 0.06} ${size * 0.03} -${size * 0.1}" stroke="#B45309" stroke-width="${size * 0.025}"/>
    </g>
  </svg>`;
}

async function writeIcon(name: string, size: number, maskable: boolean) {
  await sharp(Buffer.from(iconSvg(size, maskable)))
    .png()
    .toFile(join(outDir, name));
}

async function main() {
  await Promise.all([
    writeIcon("icon-192.png", 192, false),
    writeIcon("icon-512.png", 512, false),
    writeIcon("maskable-512.png", 512, true),
    writeIcon("apple-touch-icon.png", 180, false),
  ]);
  console.log(`Wrote icons to ${outDir}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
