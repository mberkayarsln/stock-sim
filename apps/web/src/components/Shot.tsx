import { screenshotFile, screenshotSrc } from '../screenshots';
import { Mark } from './Mark';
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

export function Shot({ code, label, lang, mode = 'phone', from = 0, to = 1, width }: ShotProps) {
  const section = mode === 'section';
  const top = mode === 'top';
  const span = section ? to - from : top ? to : 1;

  const pick = (theme: 'light' | 'dark') => screenshotSrc(screenshotFile(code, lang, theme)) ?? screenshotSrc(screenshotFile(code, 'en', theme));
  const lightSrc = pick('light');
  const darkSrc = pick('dark') ?? lightSrc;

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
              <Mark size={44} />
              <div className={styles.title}>{label}</div>
            </div>
          )}
          {!section && <div className={styles.island} aria-hidden="true" />}
        </div>
      </div>
    </figure>
  );
}
