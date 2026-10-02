import { LessonVisualSpec } from '@/api/types';
import { Diagram, Illustration } from '@/illustrations/themed-svg';

export function LessonVisual({ visual }: { visual: LessonVisualSpec }) {
  if (visual.type === 'illustration') {
    const name = typeof visual.params?.name === 'string' ? visual.params.name : '';
    return name ? <Illustration name={name} /> : null;
  }
  return <Diagram type={visual.type} />;
}
