export const NAME = 'Stock Sim';
export const SITE_URL = 'https://stockmarketsimulator.app';
export const EMAIL = 'support@stockmarketsimulator.app';
export const APP_STORE_ID = '6822006932';
export const APP_STORE_URL = `https://apps.apple.com/app/id${APP_STORE_ID}`;

export type Lang = 'en' | 'tr';

export const ROUTES = {
  home: { en: '/', tr: '/tr/' },
  privacy: { en: '/privacy/', tr: '/tr/privacy/' },
  terms: { en: '/terms/', tr: '/tr/terms/' },
  support: { en: '/support/', tr: '/tr/support/' },
  deleteAccount: { en: '/delete-account/', tr: '/tr/delete-account/' },
} as const;

export type PageKey = keyof typeof ROUTES;
