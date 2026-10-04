import { ROUTES, type Lang, type PageKey } from '../site';
import styles from './LangSwitch.module.css';

const OPTIONS: { key: Lang; short: string; long: string }[] = [
  { key: 'tr', short: 'TR', long: 'Türkçe' },
  { key: 'en', short: 'EN', long: 'English' },
];

export function LangSwitch({ lang, page, long = false }: { lang: Lang; page: PageKey; long?: boolean }) {
  return (
    <div className={long ? `${styles.switch} ${styles.long}` : styles.switch}>
      {OPTIONS.map((o) => (
        <a key={o.key} href={ROUTES[page][o.key]} hrefLang={o.key} lang={o.key} aria-current={o.key === lang ? 'true' : undefined}>
          {long ? o.long : o.short}
        </a>
      ))}
    </div>
  );
}
