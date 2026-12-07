import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';

const seed = await readFile(new URL('../src/lib/seed-data.ts', import.meta.url), 'utf8');
const routesConfig = await readFile(new URL('../src/config/routes.ts', import.meta.url), 'utf8');
const seedGroups = new Map([
  ['/klientai', 'seedClients'], ['/uzsakymai', '_seedOrdersRaw'],
  ['/saskaitos', 'seedInvoices'], ['/vilkikai', 'seedTrucks'],
  ['/puspriekabes', 'seedTrailers'], ['/kuro-kortes', 'seedFuelCards'],
  ['/personalas', 'seedEmployees'], ['/kuras', 'seedFuelTransactions'],
  ['/komandiruotes', 'seedBusinessTrips'], ['/kuro-nurasymas', 'seedFuelWriteoffs'],
]);
const routes = new Set(
  [...routesConfig.matchAll(/:\s*'(\/[a-z\-\/]+)'/g)].map(([, path]) => path),
);

for (const [prefix, group] of seedGroups) {
  const declaration = seed.split(`const ${group}:`)[1]?.split(/^\];/m)[0] ?? '';
  for (const [, id] of declaration.matchAll(/^\s{2,4}id:\s*['"]([a-z0-9-]+)['"]/gm)) {
    routes.add(`${prefix}/${id}`);
  }
}

await Promise.all([...routes].map(async (route) => {
  const target = new URL(`../dist${route}/`, import.meta.url);
  await mkdir(target, { recursive: true });
  await copyFile(new URL('../dist/index.html', import.meta.url), new URL('index.html', target));
}));
await copyFile(new URL('../dist/index.html', import.meta.url), new URL('../dist/404.html', import.meta.url));
await writeFile(new URL('../dist/_redirects', import.meta.url), '/* /index.html 200\n');
