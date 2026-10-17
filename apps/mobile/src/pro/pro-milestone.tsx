import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { PrimaryButton } from '@/components/primary-button';
import { Illustration } from '@/illustrations/themed-svg';
import { LevelView } from '@/api/types';
import { ProBadge } from './pro-badge';

export function ProMilestone({ visible, next, remaining, onClose }: { visible: boolean; next: LevelView[]; remaining: number; onClose: () => void }) {
  const { colors: c } = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top + 24 }}>
        <ScrollView contentContainerStyle={styles.content}>
          <Illustration name="pro-milestone" style={{ width: 120, alignSelf: 'center' }} />
          <View style={{ gap: 8, alignItems: 'center' }}>
            <AppText variant="caption" color="brandText" style={{ fontWeight: '600' }}>{t('pro.milestone.eyebrow')}</AppText>
            <AppText variant="title" style={styles.center}>{t('pro.milestone.title')}</AppText>
            <AppText variant="body" color="muted" style={[styles.center, { lineHeight: 22 }]}>{t('pro.milestone.body')}</AppText>
          </View>
          <View style={[styles.card, { backgroundColor: c.surface }]}>
            <View style={styles.cardHead}>
              <AppText variant="bodyMedium" style={{ fontWeight: '600', flex: 1 }}>{t('pro.milestone.next')}</AppText>
              <ProBadge />
            </View>
            {next.map((lv) => (
              <View key={lv.n} style={[styles.levelRow, { borderTopColor: c.border }]}>
                <Illustration name={`level-${lv.n}`} style={{ width: 32, opacity: 0.55 }} />
                <AppText variant="body" style={{ flex: 1 }}>{lv.title}</AppText>
                <AppText variant="caption" color="muted" tabular>{t('pro.milestone.level', { n: lv.n })}</AppText>
              </View>
            ))}
            <AppText variant="caption" color="muted" style={{ paddingTop: 10 }}>{t('pro.milestone.more', { count: remaining })}</AppText>
          </View>
        </ScrollView>
        <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
          <PrimaryButton
            label={t('pro.explore')}
            onPress={() => {
              onClose();
              router.push('/(app)/pro');
            }}
          />
          <Pressable onPress={onClose} style={styles.back}>
            <AppText variant="bodyMedium" color="brandText">{t('pro.milestone.back')}</AppText>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16, paddingBottom: 24, gap: 24 },
  center: { textAlign: 'center' },
  card: { borderRadius: 16, padding: 16 },
  cardHead: { flexDirection: 'row', alignItems: 'center', paddingBottom: 10 },
  levelRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderTopWidth: 1 },
  footer: { paddingHorizontal: 16, gap: 4 },
  back: { height: 44, alignItems: 'center', justifyContent: 'center' },
});
