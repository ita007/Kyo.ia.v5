import { ICONS } from './icons-data.mjs';
const ic = ICONS.find((i) => i.id === Number(process.argv[2] || 16)) || ICONS[3];
process.stdout.write(ic.brand);
