import { messages } from '../i18n';
import { EMAIL, ROUTES, type Lang } from '../site';
import styles from './Page.module.css';

const LINKS = ['deleteAccount', 'privacy', 'terms'] as const;

export function SupportPage({ lang }: { lang: Lang }) {
  const t = messages[lang];
  const p = t.pages.support;
  const questions = t.home.faq(EMAIL).map(([q]) => q);

  return (
    <div className={`wrap ${styles.page}`}>
      <div className={styles.head}>
        <h1>{p.title}</h1>
        <p className={styles.lead}>{p.lead}</p>
      </div>
      <div className={styles.cols}>
        <div className={styles.emailCard}>
          <div className={styles.label}>{p.emailLabel}</div>
          <a className={styles.email} href={`mailto:${EMAIL}`}>{EMAIL}</a>
          <p className={styles.hint}>{p.emailHint}</p>
        </div>
        <div className={styles.side}>
          <h2>{p.faqTitle}</h2>
          <ul className={styles.faq}>
            {questions.map((q) => (
              <li key={q}><a href={`${ROUTES.home[lang]}#faq`}>{q}</a></li>
            ))}
          </ul>
          <div className={styles.links}>
            {LINKS.map((k) => <a key={k} href={ROUTES[k][lang]}>{t.footer.links[k]}</a>)}
          </div>
        </div>
      </div>
    </div>
  );
}
