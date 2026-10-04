import type { Metadata } from 'next';
import { messages } from './i18n';
import { NAME, ROUTES, type Lang, type PageKey } from './site';

export function pageMetadata(lang: Lang, page: PageKey, title?: string): Metadata {
  const t = messages[lang];
  const fullTitle = title ? `${title} · ${NAME}` : `${NAME} · ${t.meta.title}`;
  const routes = ROUTES[page];
  return {
    title: fullTitle,
    description: t.meta.description,
    alternates: {
      canonical: routes[lang],
      languages: { tr: routes.tr, en: routes.en, 'x-default': routes.tr },
    },
    openGraph: {
      type: 'website',
      siteName: NAME,
      title: fullTitle,
      description: t.meta.description,
      url: routes[lang],
      locale: lang === 'tr' ? 'tr_TR' : 'en_US',
    },
    twitter: { card: 'summary_large_image' },
  };
}
