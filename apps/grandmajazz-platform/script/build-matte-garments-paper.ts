import { readFile, readdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import sharp from 'sharp';

const root = fileURLToPath(new URL('../client/public/garments/paper/', import.meta.url));
const outputRoot = fileURLToPath(new URL('../client/src/garments/paper-v4/', import.meta.url));
const images = new Map<string, Buffer>([
  ['natural-paper-v2.webp', await sharp(path.join(root, 'natural-paper-v2.webp')).png().toBuffer()],
  ['garments-mark.png', await readFile(path.join(root, 'garments-mark.png'))],
  ['garments-wordmark.png', await readFile(path.join(root, 'garments-wordmark.png'))],
]);
const selected = new Set(process.argv.slice(2));
const templates = (await readdir(root)).filter(name => /^(reverse|closing)-(\d{3}|default)-v2\.svg$/.test(name));
for (const name of selected) if (!templates.includes(name)) throw new Error(`Unknown paper template: ${name}`);
for (const filename of templates.filter(name => !selected.size || selected.has(name)).sort()) {
  let svg = (await readFile(path.join(root, filename), 'utf8')).replace('opacity=".78" preserveAspectRatio', 'opacity=".90" preserveAspectRatio');
  // Keep each template’s original brown ink; emboss only the existing marks.
  svg = svg.replace('stdDeviation=".8"', 'stdDeviation="1.1"').replace('dx="1.3" dy="1.7"', 'dx="2.1" dy="3.1"').replace('flood-opacity=".24"', 'flood-opacity=".38"');
  svg = svg.replace(/(<image x="455"[^>]+href="garments-wordmark.png"\/>)/g, '<g filter="url(#emboss)">$1</g>');
  const embedded = svg.replace(/href="(natural-paper-v2\.webp|garments-(?:mark|wordmark)\.png)"/g, (_match, name: string) => `href="data:image/png;base64,${images.get(name)!.toString('base64')}"`);
  const rendered = await sharp(Buffer.from(embedded), { density: 144 }).resize(1620, 2160).webp({ quality: 92, smartSubsample: true }).toBuffer();
  const output = filename.replace('-v2.svg', '-v4');
  await writeFile(path.join(outputRoot, `${output}.webp`), rendered);
  console.log(`${output}: ${rendered.length} bytes`);
}
