/**
 * Turn the large AI source plates into web-ready AVIF/WebP.
 *
 * Source: references/source-images/*.png (not served)
 * Output: public/img/*-{2400,1200}.{avif,webp}
 *
 * Usage: pnpm images
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const root = process.cwd();
const sourceDir = join(root, "references", "source-images");
const outputDir = join(root, "public", "img");
mkdirSync(outputDir, { recursive: true });

const plates = [
  { source: "Kerala_temple_at_dawn.png", name: "hero-dawn", widths: [2400, 1200] },
  { source: "Banana_leaf.png", name: "banana-leaf", widths: [2400, 1200] },
  { source: "Brass_oil_lamp_burning.png", name: "temple-lamp", widths: [2400, 1200] },
  { source: "Kerala_village_sunrise_landscape_footer.png", name: "paddy-footer", widths: [2400, 1200] },
];

async function main() {
  for (const plate of plates) {
    for (const width of plate.widths) {
      const input = join(sourceDir, plate.source);
      const resized = sharp(input).resize({ width, withoutEnlargement: true });
      await resized
        .clone()
        .avif({ quality: 52, effort: 6 })
        .toFile(join(outputDir, `${plate.name}-${width}.avif`));
      await resized
        .clone()
        .webp({ quality: 78, effort: 5 })
        .toFile(join(outputDir, `${plate.name}-${width}.webp`));
      const meta = await sharp(input).metadata();
      console.log(`${plate.name}-${width}: ${meta.width}x${meta.height} -> ${width}px`);
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
