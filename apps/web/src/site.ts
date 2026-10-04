export const NAME = 'Borsa Sim';
export const SITE_URL = 'https://example.app';
export const EMAIL = 'destek@ornek.app';

export type Lang = 'tr' | 'en';

export const ROUTES = {
  home: { tr: '/', en: '/en/' },
  privacy: { tr: '/gizlilik/', en: '/en/privacy/' },
  terms: { tr: '/kosullar/', en: '/en/terms/' },
  support: { tr: '/destek/', en: '/en/support/' },
  deleteAccount: { tr: '/hesap-silme/', en: '/en/delete-account/' },
} as const;

export type PageKey = keyof typeof ROUTES;
