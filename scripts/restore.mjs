// npm run restore -- <folder> --dataset <name>: puts a backup back.
// Texts with the same ID are replaced, everything else in the dataset stays.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { mutate, query, stop, TYPES, upload } from './sanity.mjs';

const args = process.argv.slice(2);
const at = args.indexOf('--dataset');
const dataset = at >= 0 ? args.splice(at, 2)[1] : undefined;
const [folder] = args;
if (!folder || !dataset) stop('Gebruik: npm run restore -- reservekopie/<map> --dataset <naam>\nVoor je echte website is de naam: production');
if (!existsSync(join(folder, 'inhoud.json'))) stop(`In "${folder}" staat geen volledige reservekopie.`);
const token = process.env.SANITY_WRITE_TOKEN;
if (!token) stop('Hiervoor heb je een schrijfsleutel nodig, zie .env.example.');
const { texts, photos } = JSON.parse(readFileSync(join(folder, 'inhoud.json'), 'utf8'));

try {
  const now = new Set(await query(dataset, '*[!(_type match "system.**")]._id', token));
  const same = texts.filter((doc) => now.has(doc._id)).length;
  console.log(`Kopie: ${texts.length} teksten en ${photos.length} foto's.\nIn "${dataset}" worden ${same} teksten vervangen en ${texts.length - same} toegevoegd. De rest blijft staan.`);
  if (dataset === 'production') {
    if (!process.stdin.isTTY) stop('Dit is je echte website. Start deze opdracht zelf in een terminal, dan vraagt ze om een bevestiging.');
    const ask = createInterface({ input: process.stdin, output: process.stdout });
    const answer = await ask.question('\nDit is je ECHTE website en gaat meteen online. Maak eerst een nieuwe reservekopie.\nTyp "terugzetten" om door te gaan: ');
    ask.close();
    if (answer.trim().toLowerCase() !== 'terugzetten') stop('Gestopt. Er is niets veranderd.');
  }
  const renamed = new Map();
  for (const photo of photos) {
    if (now.has(photo._id)) continue;
    const bytes = readFileSync(join(folder, 'fotos', `${photo._id}.${photo.extension}`));
    const saved = await upload(dataset, bytes, photo.mimeType ?? TYPES[photo.extension], photo.originalFilename ?? photo._id, token);
    // A photo's name comes from its content. Another version of it gets another name.
    if (saved._id !== photo._id) renamed.set(photo._id, saved._id);
  }
  // Everything in one go: either all texts are put back, or none.
  const point = (value) => {
    if (Array.isArray(value)) return value.map(point);
    if (!value || typeof value !== 'object') return value;
    return Object.fromEntries(Object.entries(value).map(([name, v]) => [name, name === '_ref' ? (renamed.get(v) ?? v) : point(v)]));
  };
  await mutate(dataset, texts.map(point).map(({ _rev, _updatedAt, ...doc }) => ({ createOrReplace: doc })), token);
  console.log(`\nKlaar: alles uit de kopie staat weer in "${dataset}".`);
} catch (error) {
  stop(`Terugzetten is niet gelukt.\n${error.message}`);
}
