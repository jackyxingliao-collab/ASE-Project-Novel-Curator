import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { validateCatalogue } from './catalogue.mjs';

export const assets = new Map([
  ['index.html', 'index.html'],
  ['app.js', 'app.js'],
  ['discovery.mjs', 'discovery.mjs'],
  ['styles.css', 'styles.css'],
  ['Novel Curator.png', 'Novel Curator.png'],
  ['study-ui.mjs', 'study-ui.mjs'],
  ['study/form-url.mjs', 'study/form-url.mjs'],
  ['study/client.mjs', 'study/client.mjs'],
  ['study/consent.mjs', 'study/consent.mjs'],
  ['study/questions.json', 'study/questions.json'],
  ['catalogue.json', 'data/catalogue.p2.json'],
]);

const utf8 = new TextDecoder('utf-8', { fatal: true });
const catalogueFile = await readFile('data/catalogue.p2.json');
const catalogue = JSON.parse(utf8.decode(catalogueFile));
validateCatalogue(catalogue);
const synthetic = /^SYNTHETIC(?:-|$)/i.test(catalogue.catalogueVersion);
if (catalogue.catalogueVersion.startsWith('NGAN-LOCAL-')) {
  throw new Error('Use a cleared catalogue for the public build.');
}
if ((process.env.P2_STUDY_MODE === 'live') === synthetic) {
  throw new Error('The catalogue version and study mode must both be synthetic or both be live.');
}

await mkdir('dist', { recursive: true });
const output = resolve('dist');
const publicFiles = new Set(assets.keys());
const publicDirectories = new Set([...publicFiles].map(dirname));
for (const entry of await readdir(output, { recursive: true, withFileTypes: true })) {
  const name = resolve(entry.parentPath, entry.name).slice(output.length + 1).replaceAll('\\', '/');
  if (entry.isDirectory() ? !publicDirectories.has(name) : !entry.isFile() || !publicFiles.has(name)) {
    throw new Error('Unexpected file in the public output. Use a clean dist directory.');
  }
}

for (const [target, source] of assets) {
  const destination = resolve(output, target);
  await mkdir(dirname(destination), { recursive: true });
  if (target === 'study/questions.json') {
    const { q1, q2, q3 } = JSON.parse(utf8.decode(await readFile(source)));
    await writeFile(destination, JSON.stringify({ q1, q2, q3 }) + '\n', 'utf8');
  } else {
    if (target !== 'Novel Curator.png') utf8.decode(await readFile(source));
    await copyFile(source, destination);
  }
}
console.log('Catalogue %s | %d records | SHA-256 %s', catalogue.catalogueVersion, catalogue.novels.length,
  createHash('sha256').update(catalogueFile).digest('hex'));
