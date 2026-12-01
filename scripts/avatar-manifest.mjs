#!/usr/bin/env node
// Genera frontend/public/avatar/manifest.json a partir de los PNG que haya en
// esa carpeta. El avatar lo usa para saber qué renders existen y no pedir
// imágenes que no están (evita 404 y permite degradar de tier).
//
// Uso: node scripts/avatar-manifest.mjs [carpeta]
//      npm run avatar:manifest      (desde frontend/)

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const defaultDir = fileURLToPath(new URL('../frontend/public/avatar', import.meta.url));
const dir = process.argv[2] ? path.resolve(process.argv[2]) : defaultDir;

if (!fs.existsSync(dir)) {
  console.error(`No existe la carpeta ${dir}`);
  process.exit(1);
}

const manifest = { bodies: [], gear: [], spirit: [], accessories: [] };
const patterns = [
  [/^body-(\d{2})\.png$/i, (m) => manifest.bodies.push(Number(m[1]))],
  [/^gear-(\d)\.png$/i, (m) => manifest.gear.push(Number(m[1]))],
  [/^spirit-(\d{2})\.png$/i, (m) => manifest.spirit.push(Number(m[1]))],
  [/^acc-([a-z0-9-]+)\.png$/i, (m) => manifest.accessories.push(m[1])]
];

for (const file of fs.readdirSync(dir)) {
  for (const [pattern, add] of patterns) {
    const match = file.match(pattern);
    if (match) add(match);
  }
}

for (const key of Object.keys(manifest)) {
  manifest[key] = [...new Set(manifest[key])].sort((a, b) => (a > b ? 1 : a < b ? -1 : 0));
}

const out = path.join(dir, 'manifest.json');
fs.writeFileSync(out, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(
  `manifest.json: ${manifest.bodies.length} cuerpos, ${manifest.gear.length} equipos, ` +
    `${manifest.spirit.length} espíritus, ${manifest.accessories.length} accesorios`
);
