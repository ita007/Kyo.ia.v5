// Source unique des 5 icônes proposées (viewBox 1024, contenu dans la zone sûre).
const star = (cx, cy, r, fill, op = 1) => {
  const k = r * 0.18;
  return `<path d="M${cx} ${cy - r} Q${cx + k} ${cy - k} ${cx + r} ${cy} Q${cx + k} ${cy + k} ${cx} ${cy + r} Q${cx - k} ${cy + k} ${cx - r} ${cy} Q${cx - k} ${cy - k} ${cx} ${cy - r}Z" fill="${fill}" fill-opacity="${op}"/>`;
};
const rays = Array.from({ length: 8 }, (_, i) =>
  `<rect x="494" y="268" width="36" height="96" rx="18" fill="#fde047" transform="rotate(${i * 45} 512 512)"/>`).join('');

export const ICONS = [
  {
    id: 1, name: 'Gumzo', meaning: 'discussion, en swahili', shape: 'Bulle de dialogue',
    bg: ['#0f766e', '#14b8a6'], brand: '#0f766e',
    fg: `<rect x="272" y="288" width="480" height="340" rx="110" fill="#fff"/>
<path d="M388 600 L388 744 L548 612 Z" fill="#fff"/>
<circle cx="408" cy="458" r="34" fill="#0f766e"/><circle cx="512" cy="458" r="34" fill="#0f766e"/><circle cx="616" cy="458" r="34" fill="#0f766e"/>`
  },
  {
    id: 2, name: 'Robo', meaning: 'le petit robot', shape: 'Tête de robot',
    bg: ['#0b1f33', '#16405f'], brand: '#16405f',
    fg: `<line x1="512" y1="262" x2="512" y2="336" stroke="#fff" stroke-width="28" stroke-linecap="round"/>
<circle cx="512" cy="240" r="34" fill="#5eead4"/>
<rect x="268" y="330" width="488" height="372" rx="120" fill="#fff"/>
<rect x="224" y="456" width="44" height="120" rx="22" fill="#fff"/><rect x="756" y="456" width="44" height="120" rx="22" fill="#fff"/>
<circle cx="416" cy="494" r="46" fill="#0b1f33"/><circle cx="608" cy="494" r="46" fill="#0b1f33"/>
<path d="M416 594 Q512 664 608 594" stroke="#0b1f33" stroke-width="30" stroke-linecap="round" fill="none"/>`
  },
  {
    id: 3, name: 'Uliza', meaning: 'demande, en swahili', shape: 'Étincelle',
    bg: ['#4338ca', '#7c3aed'], brand: '#4338ca',
    fg: `${star(470, 570, 240, '#fff')}${star(724, 330, 104, '#fff', 0.92)}`
  },
  {
    id: 4, name: 'Rafiki', meaning: 'ami, en swahili', shape: 'Bulle souriante',
    bg: ['#f59e0b', '#f97316'], brand: '#c2410c',
    fg: `<circle cx="512" cy="500" r="250" fill="#fff"/>
<path d="M360 690 L330 790 L470 722 Z" fill="#fff"/>
<circle cx="430" cy="470" r="32" fill="#c2410c"/><circle cx="594" cy="470" r="32" fill="#c2410c"/>
<path d="M410 550 Q512 650 614 550" stroke="#c2410c" stroke-width="32" stroke-linecap="round" fill="none"/>`
  },
  {
    id: 5, name: 'Mwanga', meaning: 'lumière, en swahili', shape: 'Soleil',
    bg: ['#1d4ed8', '#0ea5e9'], brand: '#1d4ed8',
    fg: `<circle cx="512" cy="512" r="130" fill="#fde047"/>${rays}`
  },
  {
    id: 6, name: 'kyo.ia', meaning: 'le bon moment (kairos)', shape: 'Bulle avec un K',
    bg: ['#0f172a', '#4338ca'], brand: '#4f46e5',
    fg: `<rect x="262" y="262" width="500" height="420" rx="130" fill="#fff"/>
<path d="M590 648 L700 774 L716 640 Z" fill="#fff"/>
<g stroke="#0f172a" stroke-width="58" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M418 410 V614"/><path d="M590 410 L424 512 L596 616"/></g>
<circle cx="668" cy="606" r="30" fill="#f59e0b"/>`
  },
  {
    id: 7, name: 'kyo.ia', meaning: 'monogramme K avec étincelle', shape: 'K lumineux',
    bg: ['#06061a', '#1e1b4b'], brand: '#6d28d9',
    fg: `<defs><linearGradient id="kg" gradientUnits="userSpaceOnUse" x1="300" y1="280" x2="740" y2="760"><stop offset="0" stop-color="#22d3ee"/><stop offset="1" stop-color="#8b5cf6"/></linearGradient></defs>
<rect x="318" y="282" width="88" height="460" rx="44" fill="url(#kg)"/>
<path d="M410 520 L610 372" stroke="url(#kg)" stroke-width="88" stroke-linecap="round" fill="none"/>
<path d="M452 508 L690 724" stroke="url(#kg)" stroke-width="88" stroke-linecap="round" fill="none"/>
${star(704, 316, 86, '#fff')}`
  },
  {
    id: 8, name: 'kyo.ia', meaning: 'monogramme K en orbite', shape: 'K dans un anneau orbital',
    bg: ['#050510', '#1e1b4b'], brand: '#5b21b6',
    fg: `<defs><linearGradient id="kg2" gradientUnits="userSpaceOnUse" x1="260" y1="260" x2="780" y2="780"><stop offset="0" stop-color="#22d3ee"/><stop offset="1" stop-color="#a78bfa"/></linearGradient></defs>
<circle cx="512" cy="512" r="290" fill="none" stroke="url(#kg2)" stroke-width="14"/>
<circle cx="512" cy="512" r="236" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="5" stroke-dasharray="1 20" stroke-linecap="round"/>
<circle cx="698.4" cy="289.8" r="40" fill="#22d3ee" fill-opacity=".22"/><circle cx="698.4" cy="289.8" r="20" fill="#fff"/><circle cx="611.2" cy="784.5" r="40" fill="#22d3ee" fill-opacity=".22"/><circle cx="611.2" cy="784.5" r="20" fill="#fff"/><circle cx="226.4" cy="461.6" r="40" fill="#22d3ee" fill-opacity=".22"/><circle cx="226.4" cy="461.6" r="20" fill="#fff"/>
<rect x="410" y="378" width="68" height="268" rx="34" fill="url(#kg2)"/>
<path d="M452 514 L590 408" stroke="url(#kg2)" stroke-width="68" stroke-linecap="round" fill="none"/>
<path d="M476 512 L606 640" stroke="url(#kg2)" stroke-width="68" stroke-linecap="round" fill="none"/>
${star(650, 368, 58, '#fff')}`
  },
  {
    id: 9, name: 'kyo.ia', meaning: 'monogramme K en orbite, sans étincelle', shape: 'K orbital',
    bg: ['#050510', '#1e1b4b'], brand: '#5b21b6',
    fg: `<defs><linearGradient id="kg3" gradientUnits="userSpaceOnUse" x1="260" y1="260" x2="780" y2="780"><stop offset="0" stop-color="#22d3ee"/><stop offset="1" stop-color="#a78bfa"/></linearGradient></defs>
<circle cx="512" cy="512" r="290" fill="none" stroke="url(#kg3)" stroke-width="14"/>
<circle cx="512" cy="512" r="236" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="5" stroke-dasharray="1 20" stroke-linecap="round"/>
<circle cx="698.4" cy="289.8" r="20" fill="#fff"/><circle cx="611.2" cy="784.5" r="20" fill="#fff"/><circle cx="226.4" cy="461.6" r="20" fill="#fff"/>
<rect x="420" y="378" width="68" height="268" rx="34" fill="url(#kg3)"/>
<path d="M462 514 L600 408" stroke="url(#kg3)" stroke-width="68" stroke-linecap="round" fill="none"/>
<path d="M486 512 L616 640" stroke="url(#kg3)" stroke-width="68" stroke-linecap="round" fill="none"/>`
  },
  {
    id: 10, name: 'Planète', meaning: 'une planète et son anneau', shape: 'Planète',
    bg: ['#0b1026', '#1e3a8a'], brand: '#1d4ed8',
    fg: `<defs><linearGradient id="pg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fde68a"/><stop offset=".5" stop-color="#f472b6"/><stop offset="1" stop-color="#8b5cf6"/></linearGradient><clipPath id="front"><rect x="0" y="512" width="1024" height="512"/></clipPath></defs>
<circle cx="300" cy="300" r="9" fill="#fff" fill-opacity=".7"/><circle cx="740" cy="270" r="6" fill="#fff" fill-opacity=".6"/><circle cx="700" cy="760" r="7" fill="#fff" fill-opacity=".5"/>
<g transform="rotate(-20 512 512)"><ellipse cx="512" cy="512" rx="310" ry="88" fill="none" stroke="#fff" stroke-opacity=".9" stroke-width="22"/></g>
<circle cx="512" cy="512" r="175" fill="url(#pg)"/>
<g transform="rotate(-20 512 512)" clip-path="url(#front)"><ellipse cx="512" cy="512" rx="310" ry="88" fill="none" stroke="#fff" stroke-width="22"/></g>`
  },
  {
    id: 11, name: 'Duo', meaning: 'deux bulles qui dialoguent', shape: 'Bulles',
    bg: ['#0f766e', '#22d3ee'], brand: '#0f766e',
    fg: `<rect x="350" y="262" width="400" height="290" rx="120" fill="#fff" fill-opacity=".45"/>
<path d="M650 530 L700 620 L600 540 Z" fill="#fff" fill-opacity=".45"/>
<rect x="262" y="410" width="420" height="310" rx="130" fill="#fff"/>
<path d="M350 690 L320 790 L450 712 Z" fill="#fff"/>
<circle cx="382" cy="565" r="30" fill="#0f766e"/><circle cx="472" cy="565" r="30" fill="#0f766e"/><circle cx="562" cy="565" r="30" fill="#0f766e"/>`
  },
  {
    id: 12, name: 'Ondes', meaning: 'une voix qui parle', shape: 'Ondes sonores',
    bg: ['#111827', '#312e81'], brand: '#4338ca',
    fg: `<defs><linearGradient id="wv" gradientUnits="userSpaceOnUse" x1="250" y1="280" x2="780" y2="750"><stop offset="0" stop-color="#22d3ee"/><stop offset="1" stop-color="#c084fc"/></linearGradient></defs><rect x="252" y="437" width="52" height="150" rx="26" fill="url(#wv)"/><rect x="330" y="367" width="52" height="290" rx="26" fill="url(#wv)"/><rect x="408" y="307" width="52" height="410" rx="26" fill="url(#wv)"/><rect x="486" y="387" width="52" height="250" rx="26" fill="url(#wv)"/><rect x="564" y="282" width="52" height="460" rx="26" fill="url(#wv)"/><rect x="642" y="352" width="52" height="320" rx="26" fill="url(#wv)"/><rect x="720" y="427" width="52" height="170" rx="26" fill="url(#wv)"/>`
  },
  {
    id: 13, name: 'Cristal', meaning: 'un diamant, la clarté', shape: 'Diamant',
    bg: ['#1e1b4b', '#7c3aed'], brand: '#6d28d9',
    fg: `<polygon points="330,330 512,330 400,430" fill="#eef2ff"/><polygon points="512,330 694,330 624,430" fill="#c7d2fe"/><polygon points="512,330 400,430 624,430" fill="#ffffff"/><polygon points="330,330 400,430 250,430" fill="#a5b4fc"/><polygon points="694,330 774,430 624,430" fill="#818cf8"/><polygon points="250,430 400,430 512,760" fill="#c7d2fe"/><polygon points="400,430 624,430 512,760" fill="#eef2ff"/><polygon points="624,430 774,430 512,760" fill="#a5b4fc"/>`
  },
  {
    id: 14, name: 'Hibou', meaning: 'la sagesse', shape: 'Hibou',
    bg: ['#f59e0b', '#ea580c'], brand: '#c2410c',
    fg: `<path d="M300 330 L330 230 L410 300 Q512 270 614 300 L694 230 L724 330 Q760 420 740 560 Q712 760 512 770 Q312 760 284 560 Q264 420 300 330 Z" fill="#1f2937"/>
<path d="M400 640 Q512 720 624 640 Q600 740 512 745 Q424 740 400 640 Z" fill="#374151"/>
<circle cx="420" cy="470" r="92" fill="#fff"/><circle cx="604" cy="470" r="92" fill="#fff"/>
<circle cx="432" cy="478" r="44" fill="#1f2937"/><circle cx="592" cy="478" r="44" fill="#1f2937"/>
<circle cx="446" cy="462" r="13" fill="#fff"/><circle cx="606" cy="462" r="13" fill="#fff"/>
<path d="M486 560 L538 560 L512 600 Z" fill="#f59e0b"/>`
  },
  {
    id: 15, name: 'Lotus', meaning: 'calme et équilibre', shape: 'Fleur',
    bg: ['#064e3b', '#10b981'], brand: '#047857',
    fg: `<ellipse cx="512" cy="352" rx="92" ry="176" fill="#fff" fill-opacity=".55" transform="rotate(0 512 512)"/><ellipse cx="512" cy="352" rx="92" ry="176" fill="#fff" fill-opacity=".55" transform="rotate(60 512 512)"/><ellipse cx="512" cy="352" rx="92" ry="176" fill="#fff" fill-opacity=".55" transform="rotate(120 512 512)"/><ellipse cx="512" cy="352" rx="92" ry="176" fill="#fff" fill-opacity=".55" transform="rotate(180 512 512)"/><ellipse cx="512" cy="352" rx="92" ry="176" fill="#fff" fill-opacity=".55" transform="rotate(240 512 512)"/><ellipse cx="512" cy="352" rx="92" ry="176" fill="#fff" fill-opacity=".55" transform="rotate(300 512 512)"/><circle cx="512" cy="512" r="70" fill="#fff"/>`
  },
  {
    id: 16, name: 'Lotus or', meaning: 'un lotus doré sur fond noir', shape: 'Lotus',
    bg: ['#0a0a0a', '#27272a'], brand: '#0a0a0a',
    fg: `<defs><linearGradient id="lg16" gradientUnits="userSpaceOnUse" x1="300" y1="300" x2="724" y2="724"><stop offset="0" stop-color="#fde68a"/><stop offset="1" stop-color="#d97706"/></linearGradient></defs><ellipse cx="512" cy="352" rx="92" ry="176" fill="url(#lg16)" fill-opacity=".65" transform="rotate(0 512 512)"/><ellipse cx="512" cy="352" rx="92" ry="176" fill="url(#lg16)" fill-opacity=".65" transform="rotate(60 512 512)"/><ellipse cx="512" cy="352" rx="92" ry="176" fill="url(#lg16)" fill-opacity=".65" transform="rotate(120 512 512)"/><ellipse cx="512" cy="352" rx="92" ry="176" fill="url(#lg16)" fill-opacity=".65" transform="rotate(180 512 512)"/><ellipse cx="512" cy="352" rx="92" ry="176" fill="url(#lg16)" fill-opacity=".65" transform="rotate(240 512 512)"/><ellipse cx="512" cy="352" rx="92" ry="176" fill="url(#lg16)" fill-opacity=".65" transform="rotate(300 512 512)"/><circle cx="512" cy="512" r="70" fill="#fef3c7"/>`
  },
  {
    id: 16, name: 'Lotus or', meaning: 'lotus doré sur fond noir', shape: 'Fleur',
    bg: ['#0a0a0a', '#27272a'], brand: '#18181b',
    fg: `<defs><linearGradient id="lg2" gradientUnits="userSpaceOnUse" x1="300" y1="300" x2="724" y2="724"><stop offset="0" stop-color="#fde68a"/><stop offset="1" stop-color="#d97706"/></linearGradient></defs><ellipse cx="512" cy="352" rx="92" ry="176" fill="url(#lg2)" fill-opacity=".65" transform="rotate(0 512 512)"/><ellipse cx="512" cy="352" rx="92" ry="176" fill="url(#lg2)" fill-opacity=".65" transform="rotate(60 512 512)"/><ellipse cx="512" cy="352" rx="92" ry="176" fill="url(#lg2)" fill-opacity=".65" transform="rotate(120 512 512)"/><ellipse cx="512" cy="352" rx="92" ry="176" fill="url(#lg2)" fill-opacity=".65" transform="rotate(180 512 512)"/><ellipse cx="512" cy="352" rx="92" ry="176" fill="url(#lg2)" fill-opacity=".65" transform="rotate(240 512 512)"/><ellipse cx="512" cy="352" rx="92" ry="176" fill="url(#lg2)" fill-opacity=".65" transform="rotate(300 512 512)"/><circle cx="512" cy="512" r="70" fill="#fef3c7"/>`
  }
];const NS = 'xmlns="http://www.w3.org/2000/svg"';
const grad = (i, uid = 'g') =>
  `<defs><linearGradient id="${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${i.bg[0]}"/><stop offset="1" stop-color="${i.bg[1]}"/></linearGradient></defs>`;
const zoom = (s) => `translate(512 512) scale(${s}) translate(-512 -512)`;

export const bgSvg = (i) => `<svg ${NS} viewBox="0 0 1024 1024">${grad(i)}<rect width="1024" height="1024" fill="url(#g)"/></svg>`;
export const fgSvg = (i) => `<svg ${NS} viewBox="0 0 1024 1024">${i.fg}</svg>`;
export const fullSvg = (i, uid = 'g', size = '') =>
  `<svg ${NS} viewBox="0 0 1024 1024" ${size}>${grad(i, uid)}<rect width="1024" height="1024" fill="url(#${uid})"/><g transform="${zoom(1.2)}">${i.fg}</g></svg>`;
export const splashSvg = (i) =>
  `<svg ${NS} viewBox="0 0 2732 2732"><rect width="2732" height="2732" fill="${i.bg[0]}"/><g transform="translate(1366 1366) scale(0.75) translate(-512 -512)">${i.fg}</g></svg>`;
