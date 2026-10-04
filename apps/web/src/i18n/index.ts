import type { Lang } from '../site';
import { tr, type Messages } from './tr';
import { en } from './en';

export const messages: Record<Lang, Messages> = { tr, en };
