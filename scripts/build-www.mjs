import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const out = path.join(root, 'www');

const items = [
  'index.html',
  'styles.css',
  'manifest.webmanifest',
  'sw.js',
  'privacy.html',
  'assets',
  'js'
];

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

for (const item of items) {
  const src = path.join(root, item);
  const dst = path.join(out, item);
  if (fs.existsSync(src)) {
    fs.cpSync(src, dst, { recursive: true });
  }
}

console.log('www/ gerado com sucesso para Capacitor Android!');
