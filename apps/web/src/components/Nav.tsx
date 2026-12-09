import { Mark } from './Mark';
import { LangSwitch } from './LangSwitch';
import { messages } from '../i18n';
import { APP_STORE_URL, NAME, ROUTES, type Lang, type PageKey } from '../site';
import styles from './Nav.module.css';

export function Nav({ lang, page }: { lang: Lang; page: PageKey }) {
  const t = messages[lang];
  const home = ROUTES.home[lang];
  const links = [
    { href: `${home}#features`, label: t.nav.features },
    { href: `${home}#pro`, label: t.nav.pro },
    { href: `${home}#learn`, label: t.nav.learn },
    { href: `${home}#faq`, label: t.nav.faq },
  ];
  return (
    <header className={styles.nav}>
      <div className={`wrap ${styles.row}`}>
        <a className={styles.brand} href={home} aria-label={`${NAME} · ${t.nav.home}`}>
          <Mark size={28} />
          <span>{NAME}</span>
        </a>
        <nav className={styles.desktop} aria-label={t.nav.menu}>
          {links.map((l) => (
            <a key={l.href} className={styles.link} href={l.href}>{l.label}</a>
          ))}
          <LangSwitch lang={lang} page={page} />
          <a className={styles.cta} href={APP_STORE_URL}>{t.nav.cta}</a>
        </nav>
        <details className={styles.mobile}>
          <summary aria-label={t.nav.menu}>
            <span></span><span></span><span></span>
          </summary>
          <nav className={styles.panel} aria-label={t.nav.menu}>
            {links.map((l) => (
              <a key={l.href} className={styles.link} href={l.href}>{l.label}</a>
            ))}
            <div className={styles.panelFoot}>
              <LangSwitch lang={lang} page={page} />
              <a className={styles.cta} href={APP_STORE_URL}>{t.nav.cta}</a>
            </div>
          </nav>
        </details>
      </div>
    </header>
  );
}
