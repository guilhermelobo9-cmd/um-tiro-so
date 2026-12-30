// Gera 1 único index.html autocontido (CSS + JS + SVG inline + CrazyGames SDK v3) para upload direto no CrazyGames
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const outDir = path.join(root, 'dist-crazygames-single');
fs.mkdirSync(outDir, { recursive: true });

let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
const iconSvg = fs.readFileSync(path.join(root, 'assets/icon.svg'), 'utf8');
const iconDataUrl = 'data:image/svg+xml;base64,' + Buffer.from(iconSvg).toString('base64');

html = html.replace('<link rel="manifest" href="manifest.webmanifest" />', '');
html = html.replace(
  '<link rel="icon" type="image/svg+xml" href="assets/icon.svg" />',
  `<link rel="icon" type="image/svg+xml" href="${iconDataUrl}" />`
);
html = html.replace('<link rel="stylesheet" href="styles.css" />', `<style>\n${css}\n</style>`);
html = html.replace(
  '</head>',
  '  <script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>\n</head>'
);

const scripts = [
  'js/config.js',
  'js/icons.js',
  'js/portal-sdk.js',
  'js/i18n.js',
  'js/audio.js',
  'js/physics.js',
  'js/levels.js',
  'js/renderer.js',
  'js/share.js',
  'js/app.js'
];

for (const s of scripts) {
  const code = fs.readFileSync(path.join(root, s), 'utf8').replace(/<\/script>/gi, '<\\/script>');
  html = html.replace(`<script src="${s}"></script>`, `<script>\n${code}\n</script>`);
}

fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
console.log(`Single-file CrazyGames build ready: dist-crazygames-single/index.html (${html.length} bytes)`);
