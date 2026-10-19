import type { MetadataRoute } from 'next';
import { ROUTES, SITE_URL, type PageKey } from '../site';

export const dynamic = 'force-static';

const PRIORITY: Record<PageKey, number> = { home: 1, support: 0.6, privacy: 0.3, terms: 0.3, deleteAccount: 0.2 };

export default function sitemap(): MetadataRoute.Sitemap {
  return (Object.keys(ROUTES) as PageKey[]).flatMap((page) => {
    const routes = ROUTES[page];
    const languages = { en: `${SITE_URL}${routes.en}`, tr: `${SITE_URL}${routes.tr}` };
    return (['en', 'tr'] as const).map((lang) => ({
      url: languages[lang],
      priority: PRIORITY[page],
      alternates: { languages },
    }));
  });
}
