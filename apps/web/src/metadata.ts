import type { Metadata } from 'next';
import { messages } from './i18n';
import { APP_STORE_ID, NAME, ROUTES, type Lang, type PageKey } from './site';

export function pageMetadata(lang: Lang, page: PageKey, title?: string): Metadata {
  const t = messages[lang];
  const fullTitle = title ? `${title} · ${NAME}` : `${NAME} · ${t.meta.title}`;
  const routes = ROUTES[page];
  const image = { url: `/og-${lang}.png`, width: 1200, height: 630, alt: `${NAME} · ${t.meta.title}` };
  return {
    title: fullTitle,
    description: t.meta.description,
    alternates: {
      canonical: routes[lang],
      languages: { en: routes.en, tr: routes.tr, 'x-default': routes.en },
    },
    openGraph: {
      type: 'website',
      siteName: NAME,
      title: fullTitle,
      description: t.meta.description,
      url: routes[lang],
      locale: lang === 'tr' ? 'tr_TR' : 'en_US',
      images: [image],
    },
    twitter: { card: 'summary_large_image', images: [image.url] },
    itunes: { appId: APP_STORE_ID },
  };
}
