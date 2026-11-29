// Génère assets/*.png à partir de l'icône choisie : node scripts/make-icons.mjs 4
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
import { ICONS, bgSvg, fgSvg, fullSvg, splashSvg } from './icons-data.mjs';

const id = Number(process.argv[2] || 16);
const ic = ICONS.find((i) => i.id === id);
if (!ic) { console.error(`Icône ${id} inconnue (choisis 1 à 16).`); process.exit(1); }

mkdirSync('assets', { recursive: true });
const png = (svg, file, size) => sharp(Buffer.from(svg)).resize(size, size).png().toFile(file);

await png(bgSvg(ic), 'assets/icon-background.png', 1024);
await png(fgSvg(ic), 'assets/icon-foreground.png', 1024);
await png(fullSvg(ic), 'assets/icon-only.png', 1024);
await png(splashSvg(ic), 'assets/splash.png', 2732);
await png(splashSvg(ic), 'assets/splash-dark.png', 2732);
console.log(`Icônes générées : ${ic.name} (${ic.shape})`);
