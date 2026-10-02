import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { pushOnTabs } from '@/navigation';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { useTaskGuide } from './task-guide';
import { useTranslation } from 'react-i18next';

export function TaskCompleteModal() {
  const theme = useTheme();
  const c = theme.colors;
  const completed = useTaskGuide((s) => s.completed);
  const dismiss = useTaskGuide((s) => s.dismissCompleted);
  const { t } = useTranslation();

  function backToLesson() {
    if (!completed) return;
    const lessonId = completed.lessonId;
    dismiss();
    pushOnTabs(`/(app)/lesson/${lessonId}?step=task`);
  }

  return (
    <Modal visible={!!completed} transparent animationType="fade" onRequestClose={dismiss}>
      <View style={styles.backdrop}>
        <View style={[styles.card, { backgroundColor: c.bg }]}>
          <View style={[styles.icon, { backgroundColor: c.brandSubtle }]}>
            <Svg width={28} height={28} viewBox="0 0 20 20" fill="none" stroke={c.brandText} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
              <Path d="M4.5 10.5l3.5 3.5 7.5-8" />
            </Svg>
          </View>
          <View style={{ gap: 6, alignItems: 'center' }}>
            <AppText variant="section" style={{ textAlign: 'center' }}>{t('guide.taskDone')}</AppText>
            {completed ? (
              <AppText variant="body" color="muted" style={{ textAlign: 'center', lineHeight: 22 }}>{completed.description}</AppText>
            ) : null}
          </View>
          <View style={{ gap: 8, alignSelf: 'stretch' }}>
            <Pressable style={[styles.primary, { backgroundColor: c.brand }]} onPress={backToLesson}>
              <AppText variant="emphasis" style={{ color: '#FFFFFF' }}>{t('guide.backToLesson')}</AppText>
            </Pressable>
            <Pressable style={styles.secondary} onPress={dismiss}>
              <AppText variant="emphasis" color="brandText">{t('common.close')}</AppText>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  card: { width: '100%', maxWidth: 360, borderRadius: 20, padding: 24, gap: 20, alignItems: 'center' },
  icon: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  primary: { height: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  secondary: { height: 48, alignItems: 'center', justifyContent: 'center' },
});
