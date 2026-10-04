import { screenshotFile, screenshotSrc } from '../screenshots';
import type { Lang } from '../site';
import styles from './Shot.module.css';

export interface ShotProps {
  code: string;
  label: string;
  lang: Lang;
  mode?: 'phone' | 'top' | 'section';
  from?: number;
  to?: number;
  note?: string;
  width: number;
}

const pct = (v: number) => Math.round(v * 100);

export function Shot({ code, label, lang, mode = 'phone', from = 0, to = 1, note = '', width }: ShotProps) {
  const section = mode === 'section';
  const top = mode === 'top';
  const span = section ? to - from : top ? to : 1;

  const lightName = screenshotFile(code, lang, 'light');
  const darkName = screenshotFile(code, lang, 'dark');
  const lightSrc = screenshotSrc(lightName);
  const darkSrc = screenshotSrc(darkName) ?? lightSrc;

  let noteText = note;
  if (top) noteText = `Kırpılır: üst %${pct(to)} görünür${note ? ` · ${note}` : ''}`;
  if (section) noteText = `Kesit: %${pct(from)}–%${pct(to)}${note ? ` · ${note}` : ''}`;

  return (
    <figure className={`${styles.shot} ${styles[mode]}`} style={{ maxWidth: width }}>
      <div className={styles.frame}>
        <div className={styles.screen} style={{ aspectRatio: `1206 / ${Math.round(2622 * span)}` }}>
          {lightSrc ? (
            <picture>
              {darkSrc && darkSrc !== lightSrc && <source srcSet={darkSrc} media="(prefers-color-scheme: dark)" />}
              <img
                src={lightSrc}
                alt={label}
                loading="lazy"
                decoding="async"
                style={{ top: section ? `${((-from / span) * 100).toFixed(3)}%` : 0 }}
              />
            </picture>
          ) : (
            <div className={styles.placeholder} role="img" aria-label={label}>
              {section && (
                <div className={styles.map} aria-hidden="true">
                  <div style={{ top: `${pct(from)}%`, height: `${pct(to - from)}%` }} />
                </div>
              )}
              <div className={styles.title}>{code} · {label}</div>
              <div className={styles.file}>
                <span className="only-light">{lightName}</span>
                <span className="only-dark">{darkName}</span>
              </div>
              {noteText && <div className={styles.note}>{noteText}</div>}
            </div>
          )}
          {!section && <div className={styles.island} aria-hidden="true" />}
        </div>
      </div>
    </figure>
  );
}
