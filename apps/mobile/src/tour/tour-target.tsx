import { useEffect, useRef } from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import { ZoneRect } from '@/guide/guide-zones';
import { TourTargetId } from './steps';

type Measure = () => Promise<ZoneRect | null>;

const targets = new Map<TourTargetId, Measure>();

export function measureTourTarget(id: TourTargetId): Promise<ZoneRect | null> {
  const measure = targets.get(id);
  return measure ? measure() : Promise.resolve(null);
}

interface TourTargetProps {
  id?: TourTargetId;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

export function TourTarget({ id, style, children }: TourTargetProps) {
  const ref = useRef<View>(null);

  useEffect(() => {
    if (!id) return;
    const measure: Measure = () =>
      new Promise((resolve) => {
        if (!ref.current) {
          resolve(null);
          return;
        }
        ref.current.measureInWindow((x, y, width, height) => resolve({ x, y, width, height }));
      });
    targets.set(id, measure);
    return () => {
      if (targets.get(id) === measure) targets.delete(id);
    };
  }, [id]);

  return (
    <View ref={ref} style={style} collapsable={false}>
      {children}
    </View>
  );
}
