import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { useToast } from '@/components/toast';
import { useProfile, useUpdateProfile } from '@/api/hooks';
import { RankingRow } from './ranking-row';

const NICKNAME = /^[A-Za-z0-9_ÇĞİÖŞÜçğıöşüÂâÎîÛû]{3,20}$/;

export function fallbackName(firstName: string | null | undefined, lastName: string | null | undefined, investor: string): string {
  if (!firstName) return investor;
  return lastName ? `${firstName} ${lastName.charAt(0)}.` : firstName;
}

export function Toggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  const { colors: c } = useTheme();
  return (
    <Pressable onPress={onToggle} hitSlop={6} style={[styles.switch, { backgroundColor: on ? c.brand : c.border }]}>
      <View style={[styles.knob, { left: on ? 22 : 2 }]} />
    </Pressable>
  );
}

export function NicknameForm({ withVisibility, onDone, onSkip }: { withVisibility: boolean; onDone: () => void; onSkip?: () => void }) {
  const { colors: c } = useTheme();
  const { t } = useTranslation();
  const toast = useToast();
  const profile = useProfile();
  const update = useUpdateProfile();
  const [value, setValue] = useState(profile.data?.nickname ?? '');
  const [visible, setVisible] = useState(profile.data?.leaderboardVisible ?? true);
  const [taken, setTaken] = useState(false);

  const valid = NICKNAME.test(value);
  const preview = value || fallbackName(profile.data?.firstName, profile.data?.lastName, t('common.investor'));

  async function save() {
    try {
      await update.mutateAsync({ nickname: value, ...(withVisibility ? { leaderboardVisible: visible } : {}) });
      onDone();
    } catch (error) {
      if (error instanceof Error && error.message.startsWith('409 ')) setTaken(true);
      else toast.show(t('leaderboard.saveFailed'));
    }
  }

  return (
    <View style={{ gap: 20 }}>
      <View style={{ gap: 6 }}>
        <AppText variant="caption" color="muted" style={{ fontWeight: '500' }}>{t('leaderboard.nickname')}</AppText>
        <TextInput
          value={value}
          onChangeText={(v) => {
            setValue(v.trim());
            setTaken(false);
          }}
          placeholder="yatirimci_ali"
          placeholderTextColor={c.muted}
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={20}
          style={[styles.field, { borderColor: taken ? c.down : c.border, backgroundColor: c.surface, color: c.text }]}
        />
        <AppText variant="caption" style={{ color: taken ? c.down : c.muted }}>
          {taken ? t('leaderboard.nicknameTaken') : t('leaderboard.nicknameRule')}
        </AppText>
      </View>

      <View style={{ gap: 6 }}>
        <AppText variant="caption" color="muted" style={{ fontWeight: '500' }}>{t('leaderboard.preview')}</AppText>
        <RankingRow rank={12} name={preview} avatar={profile.data?.avatar} returnPct="4.21" me style={{ borderRadius: 12, paddingHorizontal: 12 }} />
      </View>

      {withVisibility ? (
        <View style={styles.toggleRow}>
          <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
            <AppText variant="body">{t('leaderboard.visible')}</AppText>
            <AppText variant="caption" color="muted" style={{ lineHeight: 18 }}>{t('leaderboard.visibleHint')}</AppText>
          </View>
          <Toggle on={visible} onToggle={() => setVisible((v) => !v)} />
        </View>
      ) : null}

      <View style={{ gap: 4 }}>
        <Pressable
          onPress={save}
          disabled={!valid || taken || update.isPending}
          style={[styles.primary, { backgroundColor: c.brand, opacity: !valid || taken || update.isPending ? 0.4 : 1 }]}
        >
          <AppText variant="emphasis" style={{ color: '#FFFFFF' }}>{t('leaderboard.save')}</AppText>
        </Pressable>
        {onSkip ? (
          <Pressable onPress={onSkip} style={styles.secondary}>
            <AppText variant="body" style={{ color: c.brandText, fontWeight: '500' }}>{t('leaderboard.skip')}</AppText>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { height: 48, borderRadius: 12, borderWidth: 1, paddingHorizontal: 14, fontSize: 15 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 },
  primary: { height: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  secondary: { height: 44, alignItems: 'center', justifyContent: 'center' },
  switch: { width: 51, height: 31, borderRadius: 16, justifyContent: 'center' },
  knob: { position: 'absolute', top: 2, width: 27, height: 27, borderRadius: 14, backgroundColor: '#FFFFFF' },
});
