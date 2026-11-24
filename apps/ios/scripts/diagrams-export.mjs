import { readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const source = join(root, '..', 'mobile', 'src', 'illustrations');
const target = join(root, 'StockSim', 'Resources', 'Diagrams.json');

const { diagramToEnglish } = await import(pathToFileURL(join(source, 'diagram-en.ts')).href);

const diagrams = {};
for (const file of readdirSync(source).sort()) {
  if (!/^svgs.*\.ts$/.test(file)) continue;
  const mod = await import(pathToFileURL(join(source, file)).href);
  for (const [name, value] of Object.entries(mod)) {
    if (name.startsWith('DIAGRAM_SVGS')) Object.assign(diagrams, value);
  }
}

const escape = (xml) => xml.replace(/&(?![a-zA-Z]+;|#)/g, '&amp;');

const out = {};
for (const [type, raw] of Object.entries(diagrams)) {
  const xml = escape(raw);
  const en = escape(diagramToEnglish(type, raw));
  out[type] = en === xml ? { tr: xml } : { tr: xml, en };
}
writeFileSync(target, JSON.stringify(out));
console.log(`${Object.keys(out).length} diagrams`);
