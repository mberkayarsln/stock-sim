import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { inter } from '../fonts';
import { SITE_URL, type Lang } from '../site';

export const rootMetadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  icons: { icon: { url: '/favicon.svg', type: 'image/svg+xml' }, apple: '/apple-touch-icon.png' },
};

export const rootViewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FFFFFF' },
    { media: '(prefers-color-scheme: dark)', color: '#0D1017' },
  ],
};

export function RootDocument({ lang, children }: { lang: Lang; children: ReactNode }) {
  return (
    <html lang={lang} className={inter.variable}>
      <body>{children}</body>
    </html>
  );
}
