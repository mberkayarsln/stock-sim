export const NAME = 'Stock Sim';
export const SITE_URL = 'https://stockmarketsimulator.app';
export const EMAIL = 'support@stockmarketsimulator.app';

export type Lang = 'en' | 'tr';

export const ROUTES = {
  home: { en: '/', tr: '/tr/' },
  privacy: { en: '/privacy/', tr: '/tr/privacy/' },
  terms: { en: '/terms/', tr: '/tr/terms/' },
  support: { en: '/support/', tr: '/tr/support/' },
  deleteAccount: { en: '/delete-account/', tr: '/tr/delete-account/' },
} as const;

export type PageKey = keyof typeof ROUTES;
