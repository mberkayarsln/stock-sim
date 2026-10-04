import type { CSSProperties } from 'react';
import { Shot } from './Shot';
import { StoreBadges } from './StoreBadges';
import { messages } from '../i18n';
import { appIconSvg } from '../mark';
import { EMAIL, NAME, type Lang } from '../site';
import styles from './HomePage.module.css';

type ShotKey = keyof (typeof messages)['tr']['shots'];

interface FeatShot {
  code: string;
  key: ShotKey;
  mode?: 'phone' | 'top' | 'section';
  from?: number;
  to?: number;
  note?: 'holdings' | 'insight';
  wide?: boolean;
  drop?: boolean;
  fullOnMobile?: boolean;
}

const FEAT_SHOTS: FeatShot[][] = [
  [{ code: 'SS-02', key: 's02' }, { code: 'SS-03', key: 's03', mode: 'top', to: 0.55, drop: true }],
  [{ code: 'SS-04', key: 's04' }],
  [{ code: 'SS-01', key: 's01', mode: 'section', from: 0.4, to: 0.82, note: 'holdings', wide: true }],
  [
    { code: 'SS-08', key: 's08' },
    { code: 'SS-09', key: 's09', drop: true },
    { code: 'SS-14', key: 's14', mode: 'top', to: 0.5, fullOnMobile: true },
  ],
  [{ code: 'SS-02', key: 's02', mode: 'section', from: 0.56, to: 0.8, note: 'insight', wide: true }],
];

const LEVEL_COUNTS = [6, 6, 8, 8, 7, 6, 8, 8];

function shotWidths(group: FeatShot[], s: FeatShot): [number, number] {
  if (s.wide) return [460, 350];
  if (s.fullOnMobile) return [200, 350];
  if (group.length > 2) return [200, 160];
  if (group.length > 1) return [250, 160];
  return [290, 220];
}

function cx(...names: (string | false | undefined)[]): string {
  return names.filter(Boolean).join(' ');
}

export function HomePage({ lang }: { lang: Lang }) {
  const t = messages[lang];
  const h = t.home;
  const faq = h.faq(EMAIL);

  return (
    <div className={`wrap ${styles.home}`}>
      <section className={styles.hero}>
        <div className={styles.heroText}>
          <h1>{h.hero.title}</h1>
          <p className={styles.lead}>{h.hero.sub}</p>
          <StoreBadges lang={lang} id="download" />
          <div className={styles.meta}>{h.hero.meta}</div>
        </div>
        <div className={styles.heroPhones}>
          <div className={styles.front}><Shot code="SS-01" label={t.shots.s01} lang={lang} width={300} /></div>
          <div className={styles.back}><Shot code="SS-02" label={t.shots.s02} lang={lang} width={260} /></div>
        </div>
      </section>

      <section className={styles.block}>
        <h2>{h.steps.title}</h2>
        <ol className={styles.steps}>
          {h.steps.items.map((st, i) => (
            <li key={st.title}>
              <div className={`${styles.stepN} tabular`}>{i + 1}</div>
              <div className={styles.stepTitle}>{st.title}</div>
              <p className={styles.muted}>{st.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className={cx(styles.block, styles.feats)} id="features">
        <h2 className={styles.featsTitle}>{h.feats.title}</h2>
        {h.feats.items.map((f, i) => (
          <div key={f.title} className={cx(styles.feat, (i === 0 || i === 4) && styles.band, i % 2 === 1 && styles.flip)}>
            <div className={styles.featText}>
              <h3>{f.title}</h3>
              <p className={styles.muted}>{f.body}</p>
              {f.points.length > 0 && (
                <ul className={styles.points}>
                  {f.points.map(([k, v]) => (
                    <li key={k}><span className={styles.pk}>{k}</span><span className={styles.muted}>{v}</span></li>
                  ))}
                </ul>
              )}
            </div>
            <div className={styles.featMedia}>
              {FEAT_SHOTS[i].map((s) => {
                const [wd, wm] = shotWidths(FEAT_SHOTS[i], s);
                return (
                  <div
                    key={`${s.code}-${s.mode ?? 'phone'}`}
                    className={cx(styles.shotItem, s.wide && styles.wide, s.fullOnMobile && styles.fullM, s.drop && styles.drop)}
                    style={{ '--wd': `${wd}px`, '--wm': `${wm}px` } as CSSProperties}
                  >
                    <Shot
                      code={s.code}
                      label={t.shots[s.key]}
                      lang={lang}
                      mode={s.mode}
                      from={s.from}
                      to={s.to}
                      note={s.note ? h.feats.notes[s.note] : undefined}
                      width={Math.max(wd, wm)}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        ))}
        <div className={styles.soon}>
          <span className={styles.tag}>{h.soon.tag}</span>
          <span>{h.soon.text}</span>
        </div>
      </section>

      <section className={cx(styles.block, styles.learn)} id="learn">
        <div className={styles.learnTop}>
          <div className={styles.learnText}>
            <h2>{h.learn.title}</h2>
            <p className={styles.muted}>{h.learn.sub}</p>
            <ol className={styles.levels}>
              {h.learn.levels.map(([name, topics], i) => (
                <li key={name}>
                  <span className={`${styles.lvN} tabular`}>{i + 1}</span>
                  <span className={styles.lvBody}>
                    <span className={styles.lvName}>{name}</span>
                    <span className={styles.lvTopics}>{topics}</span>
                  </span>
                  <span className={`${styles.lvCount} tabular`}>{h.learn.count(LEVEL_COUNTS[i])}</span>
                </li>
              ))}
            </ol>
          </div>
          <div className={styles.pair}>
            <div className={styles.pairItem}><Shot code="SS-10" label={t.shots.s10} lang={lang} width={270} /></div>
            <div className={cx(styles.pairItem, styles.pairDrop)}><Shot code="SS-11" label={t.shots.s11} lang={lang} width={270} /></div>
          </div>
        </div>

        <div className={cx(styles.task, styles.band)}>
          <div className={cx(styles.pair, styles.taskMedia)}>
            <div className={cx(styles.pairItem, styles.sm)}><Shot code="SS-12" label={t.shots.s12} lang={lang} width={240} /></div>
            <div className={cx(styles.pairItem, styles.sm, styles.pairDrop)}><Shot code="SS-13" label={t.shots.s13} lang={lang} width={240} /></div>
          </div>
          <div className={styles.taskText}>
            <h3>{h.task.title}</h3>
            <p className={styles.muted}>{h.task.body}</p>
            <ol className={styles.taskSteps}>
              {h.task.steps.map((s, i) => (
                <li key={s}><span className={`${styles.tsN} tabular`}>{i + 1}</span><span>{s}</span></li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className={cx(styles.block, styles.trust)}>
        <div className={styles.trustHead}>
          <h2>{h.trust.title}</h2>
          <p className={styles.muted}>{h.trust.sub(NAME)}</p>
        </div>
        <dl className={styles.trustItems}>
          {h.trust.items.map((it) => (
            <div key={it.k}>
              <dt>{it.k}</dt>
              <dd className={styles.muted}>{it.v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className={cx(styles.block, styles.faq)} id="faq">
        <h2>{h.faqTitle}</h2>
        <div className={styles.faqList}>
          {faq.map(([q, a], i) => (
            <details key={q} open={i === 0}>
              <summary>
                <span className={styles.q}>{q}</span>
                <span className={styles.sign} aria-hidden="true" />
              </summary>
              <p className={styles.muted}>{a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className={cx(styles.block, styles.cta)}>
        <div className={styles.ctaIcon} dangerouslySetInnerHTML={{ __html: appIconSvg(22) }} />
        <h2>{h.cta}</h2>
        <StoreBadges lang={lang} />
      </section>
    </div>
  );
}
