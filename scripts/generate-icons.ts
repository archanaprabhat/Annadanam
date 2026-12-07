import { mkdirSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const OUT_DIR = join(process.cwd(), "public", "icons");
mkdirSync(OUT_DIR, { recursive: true });

/** A white leaf on the deep leaf-green brand colour. */
function iconSvg(size: number, maskable: boolean): string {
  const radius = maskable ? 0 : size * 0.22;
  const scale = maskable ? 0.66 : 0.82;
  const inner = 512 * scale;
  const offset = (512 - inner) / 2;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
    <rect width="512" height="512" rx="${radius}" fill="#1f4f2b"/>
    <g transform="translate(${offset} ${offset}) scale(${scale})">
      <path d="M300 108C384 172 392 272 332 342c-46 54-112 66-154 52-10-94 30-198 122-286Z" fill="#ffffff"/>
      <path d="M192 390c28-96 62-184 108-274" fill="none" stroke="#1f4f2b" stroke-width="9" stroke-linecap="round"/>
      <path d="M206 314c26 2 52-8 74-28M222 258c26 1 50-10 69-29M240 204c22 0 42-9 58-26" fill="none" stroke="#1f4f2b" stroke-width="7" stroke-linecap="round"/>
    </g>
  </svg>`;
}

async function writeIcon(name: string, size: number, maskable: boolean) {
  await sharp(Buffer.from(iconSvg(size, maskable))).png().toFile(join(OUT_DIR, name));
}

async function main() {
  await Promise.all([
    writeIcon("icon-192.png", 192, false),
    writeIcon("icon-512.png", 512, false),
    writeIcon("maskable-512.png", 512, true),
    writeIcon("apple-touch-icon.png", 180, false),
  ]);
  console.log(`Wrote leaf icons to ${OUT_DIR}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
