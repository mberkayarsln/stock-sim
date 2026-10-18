import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, useThemeControl } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { useToast } from '@/components/toast';
import { useAuth } from '@/auth/auth-provider';
import { useTour } from '@/tour/tour-store';
import { resetTo } from '@/navigation';
import { useLanguage, type LanguagePref } from '@/i18n';
import { useProfile, useUpdateProfile } from '@/api/hooks';
import { useTranslation } from 'react-i18next';

function Toggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onToggle}
      style={[styles.switch, { backgroundColor: on ? theme.colors.brand : theme.colors.border }]}
    >
      <View style={[styles.knob, { left: on ? 22 : 2 }]} />
    </Pressable>
  );
}

function Segment<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { label: string; value: T }[];
  value: T;
  onChange: (v: T) => void;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.seg, { backgroundColor: theme.colors.surface }]}>
      {options.map((o) => {
        const sel = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            style={[styles.segBtn, sel ? [{ backgroundColor: theme.colors.raised }, theme.segmentShadow] : null]}
          >
            <AppText variant="caption" tabular style={{ fontWeight: '500', color: sel ? theme.colors.text : theme.colors.muted }}>
              {o.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function SettingsScreen() {
  const theme = useTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { override, setOverride } = useThemeControl();
  const languagePref = useLanguage((s) => s.pref);
  const setLanguagePref = useLanguage((s) => s.setPref);
  const { t } = useTranslation();

  const { session } = useAuth();

  function replayTour() {
    const userId = session?.user.id;
    if (!userId) return;
    resetTo('/(app)/(tabs)/home');
    setTimeout(() => useTour.getState().start(userId), 500);
  }

  const profile = useProfile();
  const updateProfile = useUpdateProfile();
  const notifyOrders = profile.data?.notifyOrders ?? true;
  const notifyPriceAlerts = profile.data?.notifyPriceAlerts ?? true;
  const setNotify = (input: { notifyOrders?: boolean; notifyPriceAlerts?: boolean; leaderboardVisible?: boolean }) =>
    updateProfile.mutate(input, { onError: () => toast.show(t('settings.saveFailed')) });
  const leaderboardVisible = profile.data?.leaderboardVisible ?? true;
  const themeValue = override ?? 'system';

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <View style={styles.nav}>
        <Pressable onPress={() => router.back()} hitSlop={8} style={styles.back}>
          <AppText style={{ fontSize: 28, color: c.brandText, lineHeight: 30 }}>‹</AppText>
        </Pressable>
        <AppText variant="emphasis" style={{ textAlign: 'center' }}>{t('settings.title')}</AppText>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 24, gap: 24 }}>
        <View>
          <AppText variant="caption" color="muted" style={styles.secLabel}>{t('settings.appearance')}</AppText>
          <View style={[styles.row, { borderBottomWidth: 1, borderBottomColor: c.border }]}>
            <AppText variant="body">{t('settings.theme')}</AppText>
            <View style={{ width: 200 }}>
              <Segment
                value={themeValue}
                onChange={(v) => setOverride(v === 'system' ? null : v)}
                options={[
                  { label: t('settings.light'), value: 'light' },
                  { label: t('settings.dark'), value: 'dark' },
                  { label: t('settings.system'), value: 'system' },
                ]}
              />
            </View>
          </View>
          <View style={styles.row}>
            <AppText variant="body">{t('settings.language')}</AppText>
            <View style={{ width: 200 }}>
              <Segment<LanguagePref>
                value={languagePref}
                onChange={setLanguagePref}
                options={[
                  { label: 'English', value: 'en' },
                  { label: 'Türkçe', value: 'tr' },
                  { label: t('settings.system'), value: 'system' },
                ]}
              />
            </View>
          </View>
        </View>

        <View>
          <AppText variant="caption" color="muted" style={styles.secLabel}>{t('settings.notifications')}</AppText>
          <View style={[styles.row, { borderBottomWidth: 1, borderBottomColor: c.border }]}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <AppText variant="body">{t('settings.orderFilled')}</AppText>
              <AppText variant="caption" color="muted">{t('settings.orderFilledHint')}</AppText>
            </View>
            <Toggle on={notifyOrders} onToggle={() => setNotify({ notifyOrders: !notifyOrders })} />
          </View>
          <View style={[styles.row, { borderBottomWidth: 1, borderBottomColor: c.border }]}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <AppText variant="body">{t('settings.priceAlert')}</AppText>
              <AppText variant="caption" color="muted">{t('settings.priceAlertHint')}</AppText>
            </View>
            <Toggle on={notifyPriceAlerts} onToggle={() => setNotify({ notifyPriceAlerts: !notifyPriceAlerts })} />
          </View>
        </View>

        {profile.data?.guest ? null : (
        <View>
          <AppText variant="caption" color="muted" style={styles.secLabel}>{t('leaderboard.title')}</AppText>
          <Pressable style={[styles.link, { borderBottomWidth: 1, borderBottomColor: c.border }]} onPress={() => router.push('/(app)/nickname')}>
            <AppText variant="body">{t('leaderboard.nickname')}</AppText>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 }}>
              <AppText variant="body" color="muted" numberOfLines={1} style={{ flexShrink: 1 }}>{profile.data?.nickname ?? t('leaderboard.notSet')}</AppText>
              <AppText style={{ fontSize: 20, color: c.muted }}>›</AppText>
            </View>
          </Pressable>
          <View style={[styles.row, { borderBottomWidth: 1, borderBottomColor: c.border }]}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <AppText variant="body">{t('leaderboard.visible')}</AppText>
              <AppText variant="caption" color="muted">{t('leaderboard.visibleHint')}</AppText>
            </View>
            <Toggle on={leaderboardVisible} onToggle={() => setNotify({ leaderboardVisible: !leaderboardVisible })} />
          </View>
        </View>
        )}

        <View>
          <AppText variant="caption" color="muted" style={styles.secLabel}>{t('settings.other')}</AppText>
          <Pressable style={[styles.link, { borderBottomWidth: 1, borderBottomColor: c.border }]} onPress={replayTour}>
            <AppText variant="body">{t('settings.replayTour')}</AppText>
            <AppText style={{ fontSize: 20, color: c.muted }}>›</AppText>
          </Pressable>
          <Pressable style={[styles.link, { borderBottomWidth: 1, borderBottomColor: c.border }]} onPress={() => router.push('/(app)/help')}>
            <AppText variant="body">{t('settings.help')}</AppText>
            <AppText style={{ fontSize: 20, color: c.muted }}>›</AppText>
          </Pressable>
          <Pressable style={styles.link} onPress={() => router.push('/legal')}>
            <AppText variant="body">{t('settings.legal')}</AppText>
            <AppText style={{ fontSize: 20, color: c.muted }}>›</AppText>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  nav: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
  },
  back: { width: 44, height: 44, alignItems: 'flex-start', justifyContent: 'center' },
  secLabel: { fontWeight: '500', paddingBottom: 4 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 10,
  },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 52,
  },
  seg: { height: 40, flexDirection: 'row', borderRadius: 12, padding: 3, gap: 2 },
  segBtn: { flex: 1, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  switch: { width: 51, height: 31, borderRadius: 16, justifyContent: 'center' },
  knob: { position: 'absolute', top: 2, width: 27, height: 27, borderRadius: 14, backgroundColor: '#FFFFFF' },
});
