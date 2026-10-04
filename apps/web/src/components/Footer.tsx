import { Mark } from './Mark';
import { LangSwitch } from './LangSwitch';
import { messages } from '../i18n';
import { EMAIL, NAME, ROUTES, type Lang, type PageKey } from '../site';
import styles from './Footer.module.css';

const LINKS = ['privacy', 'terms', 'support', 'deleteAccount'] as const;

export function Footer({ lang, page }: { lang: Lang; page: PageKey }) {
  const t = messages[lang];
  return (
    <footer className={styles.footer}>
      <div className={`wrap ${styles.inner}`}>
        <div className={styles.top}>
          <div className={styles.who}>
            <div className={styles.brand}><Mark size={24} /><span>{NAME}</span></div>
            <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
          </div>
          <nav className={styles.links} aria-label={t.footer.links.support}>
            {LINKS.map((k) => (
              <a key={k} href={ROUTES[k][lang]} aria-current={k === page ? 'page' : undefined}>{t.footer.links[k]}</a>
            ))}
          </nav>
          <div aria-label={t.footer.language}><LangSwitch lang={lang} page={page} long /></div>
        </div>
        <div className={styles.bottom}>
          <span className={styles.note}>{t.footer.note(NAME)}</span>
          <span className={styles.copy}>© {new Date().getFullYear()} {NAME}</span>
        </div>
      </div>
    </footer>
  );
}
