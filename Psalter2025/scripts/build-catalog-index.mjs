import { readFile, readdir, writeFile } from 'node:fs/promises';

const directory = new URL('../public/psalters/', import.meta.url);
const indexFile = 'index.json';
const indexPath = new URL(indexFile, directory);
const files = (await readdir(directory))
  .filter(file => file.endsWith('.json') && file !== indexFile)
  .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
if (!files.length) throw new Error('No Psalter scores found.');

const index = await Promise.all(files.map(async file => {
  const { identifier, title, psalm, tune, verses } = JSON.parse(await readFile(new URL(file, directory), 'utf8'));
  if (!/^\d+[a-z]*$/.test(identifier) || file !== `${identifier}.json`) {
    throw new Error(`The filename and identifier must match in ${file}.`);
  }
  const searchableVerses = verses.map(text =>
    text.toLowerCase().replace(/[’']/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim());
  return { identifier, title, psalm, tune, searchableVerses };
}));

const contents = JSON.stringify(index) + '\n';
if (contents !== await readFile(indexPath, 'utf8').catch(error => {
  if (error.code === 'ENOENT') return '';
  throw error;
})) {
  await writeFile(indexPath, contents);
}
