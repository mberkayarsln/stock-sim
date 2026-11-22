import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const source = join(root, '..', 'mobile', 'src', 'illustrations');
const target = join(root, 'StockSim', 'Resources', 'Illustrations.xcassets');

const { lightColors, darkColors } = await import(pathToFileURL(join(root, '..', 'mobile', 'src', 'theme', 'tokens.ts')).href);

const illustrations = {};
for (const file of readdirSync(source).sort()) {
  if (!/^svgs.*\.ts$/.test(file)) continue;
  const mod = await import(pathToFileURL(join(source, file)).href);
  for (const [name, value] of Object.entries(mod)) {
    if (name.startsWith('ILLUSTRATION_SVGS')) Object.assign(illustrations, value);
  }
}

function css(value) {
  const m = /^rgba\(([^)]+)\)$/.exec(value);
  if (!m) return { color: value, opacity: null };
  const [r, g, b, a] = m[1].split(',').map((p) => Number(p.trim()));
  const hex = '#' + [r, g, b].map((n) => n.toString(16).padStart(2, '0')).join('').toUpperCase();
  return { color: hex, opacity: a };
}

function themed(xml, colors) {
  let out = xml.replace(/(fill|stroke|stop-color)="var\(--([a-zA-Z]+)\)"/g, (_, attr, token) => {
    const { color, opacity } = css(colors[token] ?? colors.text);
    const opacityAttr = attr === 'stop-color' ? 'stop-opacity' : `${attr}-opacity`;
    return opacity == null ? `${attr}="${color}"` : `${attr}="${color}" ${opacityAttr}="${opacity}"`;
  });
  out = out.replace(/var\(--([a-zA-Z]+)\)/g, (_, token) => css(colors[token] ?? colors.text).color);
  const box = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(out);
  if (box && !/<svg[^>]*\swidth=/.test(out)) {
    out = out.replace('<svg', `<svg width="${box[1]}" height="${box[2]}"`);
  }
  if (!/xmlns=/.test(out)) out = out.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  return out;
}

rmSync(target, { recursive: true, force: true });
mkdirSync(target, { recursive: true });
writeFileSync(join(target, 'Contents.json'), JSON.stringify({ info: { author: 'xcode', version: 1 } }, null, 2));

let count = 0;
for (const [name, xml] of Object.entries(illustrations)) {
  const dir = join(target, `${name}.imageset`);
  mkdirSync(dir, { recursive: true });
  const usesTokens = /var\(--/.test(xml);
  writeFileSync(join(dir, `${name}.svg`), themed(xml, lightColors));
  const images = [{ filename: `${name}.svg`, idiom: 'universal' }];
  if (usesTokens) {
    writeFileSync(join(dir, `${name}-dark.svg`), themed(xml, darkColors));
    images.push({ appearances: [{ appearance: 'luminosity', value: 'dark' }], filename: `${name}-dark.svg`, idiom: 'universal' });
  }
  writeFileSync(
    join(dir, 'Contents.json'),
    JSON.stringify({ images, info: { author: 'xcode', version: 1 }, properties: { 'preserves-vector-representation': true } }, null, 2),
  );
  count += 1;
}
console.log(`${count} illustrations`);
