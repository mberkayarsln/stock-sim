export const NAME = 'Stock Sim';
export const SITE_URL = 'https://stockmarketsimulator.app';
export const EMAIL = 'support@stockmarketsimulator.app';

export type Lang = 'tr' | 'en';

export const ROUTES = {
  home: { tr: '/', en: '/en/' },
  privacy: { tr: '/gizlilik/', en: '/en/privacy/' },
  terms: { tr: '/kosullar/', en: '/en/terms/' },
  support: { tr: '/destek/', en: '/en/support/' },
  deleteAccount: { tr: '/hesap-silme/', en: '/en/delete-account/' },
} as const;

export type PageKey = keyof typeof ROUTES;
