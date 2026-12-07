import { mkdir, readFile, writeFile } from 'node:fs/promises';

const assets = JSON.parse(await readFile(new URL('./demo-assets.json', import.meta.url), 'utf8'));
const directory = new URL('../public/demo/', import.meta.url);
await mkdir(directory, { recursive: true });
await Promise.all(Object.entries(assets).map(([name, base64]) =>
  writeFile(new URL(name, directory), Buffer.from(base64, 'base64')),
));
