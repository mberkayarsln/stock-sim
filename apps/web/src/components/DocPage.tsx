import { messages } from '../i18n';
import { NAME, type Lang } from '../site';
import styles from './Page.module.css';

export function DocPage({ lang, kind }: { lang: Lang; kind: 'privacy' | 'terms' }) {
  const p = messages[lang].pages;
  const doc = p[kind];
  const sections = doc.sections.map(([heading, count], i) => ({
    id: `s${i + 1}`,
    n: i + 1,
    heading,
    paragraphs: p.placeholder.slice(0, count),
  }));

  return (
    <div className={`wrap ${styles.doc}`}>
      <aside className={styles.toc}>
        <div className={styles.tocTitle}>{p.toc}</div>
        <ol>
          {sections.map((s) => (
            <li key={s.id}><a href={`#${s.id}`}>{s.heading}</a></li>
          ))}
        </ol>
      </aside>
      <article className={styles.article}>
        <header className={styles.docHead}>
          <h1>{doc.title}</h1>
          <div className={styles.updated}>{p.updated}</div>
        </header>
        <p className={styles.intro}>{doc.intro(NAME)}</p>
        {sections.map((s) => (
          <section key={s.id} id={s.id} className={styles.section}>
            <h2>{s.n}. {s.heading}</h2>
            {s.paragraphs.map((para) => <p key={para}>{para}</p>)}
          </section>
        ))}
      </article>
    </div>
  );
}
