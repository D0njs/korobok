// Перед выпуском: список файлов и версия для sw.js. node tests/release.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
const files = ['index.html', 'manifest.webmanifest', ...['src', 'assets'].flatMap(d => readdirSync(d).filter(f => f !== 'og.png').map(f => d + '/' + f))].sort();
const hash = createHash('sha256');
for (const f of files) hash.update(f).update(readFileSync(f));
const v = 'k' + hash.digest('hex').slice(0, 10);
const sw = readFileSync('sw.js', 'utf8')
  .replace(/const VERSION = .*;/, `const VERSION = '${v}';`)
  .replace(/const FILES = .*;/, `const FILES = ${JSON.stringify(['./', ...files]).replaceAll('"', "'")};`);
writeFileSync('sw.js', sw);
console.log(v, files.length, 'файлов');
