import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type { Lang } from './site';

const DIR = join(process.cwd(), 'public', 'screenshots');
const EXTENSIONS = ['webp', 'png', 'jpg'];

export function screenshotFile(code: string, lang: Lang, theme: 'light' | 'dark'): string {
  return `${code}-${lang}-${theme}`;
}

export function screenshotSrc(name: string): string | null {
  for (const ext of EXTENSIONS) {
    if (existsSync(join(DIR, `${name}.${ext}`))) return `/screenshots/${name}.${ext}`;
  }
  return null;
}
