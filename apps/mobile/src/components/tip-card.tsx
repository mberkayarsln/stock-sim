import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from './app-text';
import { TipScreen, useDismissTip, useProfile, useTip } from '@/api/hooks';
import { useTour } from '@/tour/tour-store';
import { useTaskGuide } from '@/guide/task-guide';

export function TipCard({ screen, style }: { screen: TipScreen; style?: StyleProp<ViewStyle> }) {
  const theme = useTheme();
  const c = theme.colors;
  const { t } = useTranslation();
  const tourActive = useTour((s) => s.active);
  const guideActive = useTaskGuide((s) => s.active !== null);
  const tourDone = useProfile().data?.tourDone ?? false;
  const enabled = tourDone && !tourActive && !guideActive;
  const tip = useTip(screen, enabled).data?.tip;
  const dismiss = useDismissTip(screen);

  if (!enabled || !tip) return null;
  return (
    <Animated.View key={tip.id} entering={FadeIn.duration(200)} exiting={FadeOut.duration(150)} style={[styles.card, { backgroundColor: c.brandSubtle }, style]}>
      <View style={styles.header}>
        <Svg width={16} height={16} viewBox="0 0 20 20" fill="none" stroke={c.brandText} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M10 2.5a5.5 5.5 0 00-3.2 10c.5.4.7.9.7 1.5v.5h5v-.5c0-.6.2-1.1.7-1.5a5.5 5.5 0 00-3.2-10z" />
          <Path d="M8 17.5h4" />
        </Svg>
        <AppText variant="bodyMedium" color="brandText" style={{ fontWeight: '600', flex: 1 }}>{tip.title}</AppText>
      </View>
      <AppText variant="body" style={{ lineHeight: 21 }}>{tip.body}</AppText>
      <Pressable onPress={() => dismiss.mutate(tip.id)} hitSlop={8} style={styles.action}>
        <AppText variant="bodyMedium" color="brandText" style={{ fontWeight: '600' }}>{t('tips.gotIt')}</AppText>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 14, padding: 14, gap: 8 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  action: { alignSelf: 'flex-end', paddingVertical: 2 },
});
