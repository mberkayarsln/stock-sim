import { ProFeature } from '@/api/types';

export function proFeatureOf(error: unknown): ProFeature | null {
  if (!(error instanceof Error) || !error.message.startsWith('403 ')) return null;
  try {
    const body = JSON.parse(error.message.slice(4)) as { code?: string; feature?: ProFeature };
    return body.code === 'PRO_REQUIRED' && body.feature ? body.feature : null;
  } catch {
    return null;
  }
}
