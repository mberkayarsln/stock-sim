import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const source = resolve(here, '../../mobile/src/i18n');
const target = resolve(here, '../StockSim/Resources/i18n');

function flatten(node, prefix, out) {
  for (const [key, value] of Object.entries(node)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') out[path] = value;
    else if (value && typeof value === 'object') flatten(value, path, out);
  }
  return out;
}

for (const lang of ['en', 'tr']) {
  const mod = await import(resolve(source, `${lang}.ts`));
  const flat = flatten(mod[lang], '', {});
  const sorted = Object.fromEntries(Object.keys(flat).sort().map((k) => [k, flat[k]]));
  writeFileSync(resolve(target, `${lang}.json`), JSON.stringify(sorted, null, 1) + '\n');
  console.log(`${lang}: ${Object.keys(sorted).length} keys`);
}
