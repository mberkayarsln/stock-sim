import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { Illustration } from '@/illustrations/themed-svg';
import { AVATARS } from '@/components/avatar';

export function AvatarSheet({ open, selected, onSelect, onClose }: { open: boolean; selected: string | null; onSelect: (avatar: string | null) => void; onClose: () => void }) {
  const { colors: c } = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.fill}>
        <Pressable style={styles.overlay} onPress={onClose} />
        <View style={[styles.sheet, { backgroundColor: c.bg, paddingBottom: Math.max(insets.bottom, 16) + 12 }]}>
          <View style={styles.handleWrap}>
            <View style={[styles.handle, { backgroundColor: c.border }]} />
          </View>
          <AppText variant="section" style={{ marginBottom: 16 }}>{t('avatar.title')}</AppText>
          <View style={styles.grid}>
            {AVATARS.map((a) => {
              const on = a === selected;
              return (
                <Pressable key={a} onPress={() => onSelect(a)} style={[styles.cell, { borderColor: on ? c.brand : 'transparent' }]} accessibilityLabel={t(`avatar.${a}`)}>
                  <Illustration name={`avatar-${a}`} style={styles.art} />
                </Pressable>
              );
            })}
          </View>
          {selected ? (
            <Pressable onPress={() => onSelect(null)} style={styles.remove} hitSlop={8}>
              <AppText variant="bodyMedium" color="muted">{t('avatar.remove')}</AppText>
            </Pressable>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, justifyContent: 'flex-end' },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: { borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingHorizontal: 16 },
  handleWrap: { alignItems: 'center', paddingTop: 8, paddingBottom: 12 },
  handle: { width: 36, height: 5, borderRadius: 3 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  cell: { width: '19%', aspectRatio: 1, borderRadius: 999, borderWidth: 3, padding: 2, alignItems: 'center', justifyContent: 'center' },
  art: { width: '100%' },
  remove: { height: 44, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
});
