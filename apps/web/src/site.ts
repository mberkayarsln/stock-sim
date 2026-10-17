export const NAME = 'Stock Sim';
export const SITE_URL = 'https://stockmarketsimulator.app';
export const EMAIL = 'support@stockmarketsimulator.app';

export type Lang = 'tr' | 'en';

export const ROUTES = {
  home: { tr: '/', en: '/en/' },
  privacy: { tr: '/privacy/', en: '/en/privacy/' },
  terms: { tr: '/terms/', en: '/en/terms/' },
  support: { tr: '/support/', en: '/en/support/' },
  deleteAccount: { tr: '/delete-account/', en: '/en/delete-account/' },
} as const;

export type PageKey = keyof typeof ROUTES;
