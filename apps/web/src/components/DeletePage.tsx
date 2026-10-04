import { messages } from '../i18n';
import { EMAIL, NAME, type Lang } from '../site';
import styles from './Page.module.css';

export function DeletePage({ lang }: { lang: Lang }) {
  const p = messages[lang].pages.deleteAccount;
  const subject = encodeURIComponent(lang === 'tr' ? 'Hesap silme' : 'Delete account');

  return (
    <div className={`wrap ${styles.page}`}>
      <div className={styles.head}>
        <h1>{p.title}</h1>
        <p className={styles.lead}>{p.lead(NAME)}</p>
      </div>
      <div className={styles.cols}>
        <div className={styles.col}>
          <h2>{p.inAppTitle}</h2>
          <ol className={styles.steps}>
            {p.steps.map((s, i) => (
              <li key={s}><span className={`${styles.n} tabular`}>{i + 1}</span><span>{s}</span></li>
            ))}
          </ol>
          <div className={styles.card}>
            <h2 className={styles.cardTitle}>{p.noAccessTitle}</h2>
            <p>{p.noAccess} <a href={`mailto:${EMAIL}?subject=${subject}`}>{EMAIL}</a></p>
            <p>{p.noAccessAfter}</p>
          </div>
        </div>
        <div className={styles.col}>
          <h2>{p.dataTitle}</h2>
          <ul className={styles.data}>
            {p.data.map((d) => (
              <li key={d}><span className={styles.dot} aria-hidden="true" /><span>{d}</span></li>
            ))}
          </ul>
          <p className={styles.retention}>{p.retention}</p>
        </div>
      </div>
    </div>
  );
}
