// Gera pacotes prontos para envio direto no Poki (SDK v2) e CrazyGames (SDK v3) — One Shot - Um Tiro Só
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

const COPY_FILES = [
  'styles.css',
  'manifest.webmanifest'
];
const COPY_DIRS = ['js', 'assets'];

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

function buildPortal(name, outDirName, sdkScriptTag) {
  const outDir = path.join(root, outDirName);
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  for (const f of COPY_FILES) {
    fs.copyFileSync(path.join(root, f), path.join(outDir, f));
  }
  for (const d of COPY_DIRS) {
    copyDir(path.join(root, d), path.join(outDir, d));
  }

  let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  html = html.replace('</head>', `  ${sdkScriptTag}\n</head>`);
  fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
  console.log(`[OK] Pacote ${name} gerado em ${outDirName}/`);
}

buildPortal(
  'Poki',
  'dist-poki',
  '<script src="https://game-cdn.poki.com/scripts/v2/poki-sdk.js"></script>'
);

buildPortal(
  'CrazyGames',
  'dist-crazygames',
  '<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>'
);
