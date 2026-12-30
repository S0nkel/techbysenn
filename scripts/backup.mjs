// npm run backup: saves all texts and photos from Sanity in a new folder. Changes nothing online.
import { createHash } from 'node:crypto';
import { mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { call, PROJECT, query, stop } from './sanity.mjs';

const at = process.argv.indexOf('--dataset');
const dataset = at > 0 ? process.argv[at + 1] : 'production';
const token = process.env.SANITY_READ_TOKEN || undefined;
try {
  const all = await query(dataset, '*[!(_id in path("_.**")) && !(_type match "system.**")] | order(_id)', token);
  const photos = all.filter((doc) => doc._type === 'sanity.imageAsset');
  const texts = all.filter((doc) => !doc._type.startsWith('sanity.'));
  if (!texts.length) stop('Er kwamen geen teksten uit Sanity. Er is geen kopie gemaakt.');

  const name = new Date().toLocaleString('sv-SE', { timeZone: 'Europe/Brussels' }).replace(' ', '_').replaceAll(':', '-');
  const folder = join('reservekopie', dataset === 'production' ? name : `${name}_${dataset}`);
  // Only gets its real name when everything is in it, so half a copy never looks complete.
  const busy = `${folder}_niet-af`;
  mkdirSync(join(busy, 'fotos'), { recursive: true });
  for (const [index, photo] of photos.entries()) {
    process.stdout.write(`\rFoto ${index + 1} van ${photos.length}`);
    // Only with a key does Sanity give the exact original. Without one it is the public version.
    const url = token ? `${photo.url.replace('cdn.sanity.io', `${PROJECT}.api.sanity.io`)}?dlRaw=true` : photo.url;
    const response = await call(url, { token });
    const bytes = Buffer.from(await response.arrayBuffer());
    const whole = token
      ? createHash('sha1').update(bytes).digest('hex') === photo.sha1hash
      : response.headers.get('content-type')?.startsWith('image/') && bytes.length === Number(response.headers.get('content-length') ?? bytes.length);
    if (!whole) throw new Error(`Foto ${photo._id} kwam niet goed binnen.`);
    writeFileSync(join(busy, 'fotos', `${photo._id}.${photo.extension}`), bytes);
  }
  writeFileSync(join(busy, 'inhoud.json'), JSON.stringify({ project: 'techbysenn', dataset, texts, photos }, null, 2));
  renameSync(busy, folder);

  const drafts = texts.filter((doc) => doc._id.startsWith('drafts.')).length;
  const articles = texts.filter((doc) => doc._type === 'article' && !doc._id.startsWith('drafts.')).length;
  console.log(`\nKlaar: ${articles} gepubliceerde artikels, ${texts.length - articles - drafts} andere teksten, ${drafts} concepten en ${photos.length} foto's.`);
  console.log(`Je kopie staat in: ${resolve(folder)}`);
  if (!token) console.log("\nLet op: je concepten zitten er NIET in en de foto's zijn de versie van je website, niet het origineel. Daarvoor heb je een leessleutel nodig, zie .env.example.");
} catch (error) {
  stop(`De reservekopie is niet gelukt. Probeer het straks opnieuw.\n${error.message}`);
}
