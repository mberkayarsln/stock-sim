import { readFileSync } from 'fs';
import { resolve } from 'path';
import { Language } from '../common/i18n/language';

export const TIP_SCREENS = ['home', 'discover', 'instrument', 'order', 'orders', 'learn'] as const;
export type TipScreen = (typeof TIP_SCREENS)[number];

export const TIP_CONDITIONS = ['hasPosition', 'hasPendingOrder'] as const;
export type TipCondition = (typeof TIP_CONDITIONS)[number];

interface TipText {
  title: string;
  body: string;
}

export interface Tip {
  id: string;
  screen: TipScreen;
  order: number;
  condition?: TipCondition;
  text: Record<Language, TipText>;
}

interface RawTip {
  id: string;
  screen: string;
  order: number;
  condition?: string;
  tr: TipText;
  en: TipText;
}

const TIPS_FILE = resolve(__dirname, '../../content/tips/tips.json');

export function parseTips(raw: { tips: RawTip[] }): Tip[] {
  const seen = new Set<string>();
  return raw.tips
    .map((t) => {
      if (!/^[a-z0-9-]+$/.test(t.id) || seen.has(t.id)) throw new Error(`tips: invalid or duplicate id ${t.id}`);
      seen.add(t.id);
      if (!TIP_SCREENS.includes(t.screen as TipScreen)) throw new Error(`tips: ${t.id} has an unknown screen ${t.screen}`);
      if (t.condition && !TIP_CONDITIONS.includes(t.condition as TipCondition)) {
        throw new Error(`tips: ${t.id} has an unknown condition ${t.condition}`);
      }
      for (const lang of ['tr', 'en'] as const) {
        if (!t[lang]?.title?.trim() || !t[lang]?.body?.trim()) throw new Error(`tips: ${t.id} is missing ${lang} text`);
      }
      return {
        id: t.id,
        screen: t.screen as TipScreen,
        order: t.order,
        condition: t.condition as TipCondition | undefined,
        text: { tr: t.tr, en: t.en },
      };
    })
    .sort((a, b) => a.order - b.order);
}

export const TIPS: Tip[] = parseTips(JSON.parse(readFileSync(TIPS_FILE, 'utf8')));
