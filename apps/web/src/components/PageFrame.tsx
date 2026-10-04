import type { ReactNode } from 'react';
import { Nav } from './Nav';
import { Footer } from './Footer';
import type { Lang, PageKey } from '../site';

export function PageFrame({ lang, page, children }: { lang: Lang; page: PageKey; children: ReactNode }) {
  return (
    <>
      <Nav lang={lang} page={page} />
      <main>{children}</main>
      <Footer lang={lang} page={page} />
    </>
  );
}
