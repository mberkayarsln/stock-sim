import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { messages } from '../i18n';
import type { Lang } from '../site';
import styles from './StoreBadges.module.css';

const HEIGHT = 48;

interface Badge {
  src: string;
  width: number;
  height: number;
  pad: [number, number, number, number];
}

function appStoreBadge(lang: Lang): Badge {
  const localized = `/badges/app-store-${lang}.svg`;
  const src = existsSync(join(process.cwd(), 'public', localized)) ? localized : '/badges/app-store-en.svg';
  return { src, width: 119.66407, height: 40, pad: [0, 0, 0, 0] };
}

const GOOGLE_PLAY: Record<Lang, Badge> = {
  en: { src: '/badges/google-play-en.png', width: 646, height: 250, pad: [41, 41, 41, 41] },
  tr: { src: '/badges/google-play-tr.png', width: 646, height: 250, pad: [29, 0, 29, 0] },
};

function BadgeImage({ badge, alt }: { badge: Badge; alt: string }) {
  const [top, right, bottom, left] = badge.pad;
  const scale = HEIGHT / (badge.height - top - bottom);
  const px = (v: number) => `${-Math.round(v * scale * 100) / 100}px`;
  return (
    <img
      src={badge.src}
      alt={alt}
      width={Math.round(badge.width * scale)}
      height={Math.round(badge.height * scale)}
      style={{ margin: `${px(top)} ${px(right)} ${px(bottom)} ${px(left)}` }}
    />
  );
}

export function StoreBadges({ lang, id }: { lang: Lang; id?: string }) {
  const [appStore, googlePlay] = messages[lang].badges;
  return (
    <div className={styles.badges} id={id}>
      <a href="#">
        <BadgeImage badge={appStoreBadge(lang)} alt={appStore.aria} />
      </a>
      <a href="#">
        <BadgeImage badge={GOOGLE_PLAY[lang]} alt={googlePlay.aria} />
      </a>
    </div>
  );
}
