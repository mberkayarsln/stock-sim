import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/theme-provider';
import { Illustration } from '@/illustrations/themed-svg';
import { AppText } from '@/components/app-text';
import { useToast } from '@/components/toast';
import { useCreatePriceAlert, useDeletePriceAlert, useInstrument, usePriceAlerts, useQuote } from '@/api/hooks';
import { useLivePrice } from '@/ws/price-store';
import { useSymbolSubscription } from '@/ws/use-symbol-subscription';
import { currencySymbol, formatNumber } from '@/format/money';

function parseAmount(text: string): number {
  return Number(text.trim().replace(',', '.'));
}

export default function PriceAlertScreen() {
  const theme = useTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ id: string; symbol?: string }>();
  const instrument = useInstrument(params.id);
  const symbol = instrument.data?.symbol ?? params.symbol;
  const sym = currencySymbol(instrument.data?.currency ?? 'USD');
  useSymbolSubscription(symbol ? [symbol] : []);
  const live = useLivePrice(symbol);
  const quote = useQuote(symbol);
  const price = Number(live?.price ?? quote.data?.price ?? 0);

  const alerts = usePriceAlerts(params.id);
  const create = useCreatePriceAlert();
  const remove = useDeletePriceAlert(params.id);
  const [target, setTarget] = useState('');

  const value = parseAmount(target);
  const valid = value > 0 && price > 0 && value !== price;
  const direction = value >= price ? 'ABOVE' : 'BELOW';
  const money = (n: number) => `${sym}${formatNumber(n)}`;

  const submit = () => {
    if (!valid) return;
    create.mutate(
      { instrumentId: params.id, direction, targetPrice: String(value) },
      {
        onSuccess: () => {
          setTarget('');
          toast.show(t('alert.created'));
        },
        onError: () => toast.show(t('alert.createFailed')),
      },
    );
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.header}>
        <View>
          <AppText variant="section">{t('alert.title', { symbol: symbol ?? '' })}</AppText>
          <AppText variant="caption" color="muted" tabular>{t('alert.lastPrice', { price: price > 0 ? money(price) : '—' })}</AppText>
        </View>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.close}>
          <AppText style={{ fontSize: 26, color: c.muted, lineHeight: 28 }}>×</AppText>
        </Pressable>
      </View>

      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingTop: 8, gap: 16 }}>
        <View style={[styles.card, { backgroundColor: c.surface }]}>
          <AppText variant="caption" color="muted">{t('alert.targetPrice')}</AppText>
          <View style={[styles.inputBox, { borderColor: c.border, backgroundColor: c.bg }]}>
            <AppText variant="emphasis" color="muted">{sym}</AppText>
            <TextInput
              value={target}
              onChangeText={setTarget}
              keyboardType="decimal-pad"
              placeholder={price > 0 ? formatNumber(price) : '0'}
              placeholderTextColor={c.muted}
              style={[styles.input, { color: c.text }]}
              autoFocus
            />
          </View>
          <AppText variant="body" color="muted" style={{ lineHeight: 21 }}>
            {valid ? t(direction === 'ABOVE' ? 'alert.hintAbove' : 'alert.hintBelow', { price: money(value) }) : t('alert.hint')}
          </AppText>
          <Pressable style={[styles.submit, { backgroundColor: c.brand, opacity: valid && !create.isPending ? 1 : 0.4 }]} disabled={!valid || create.isPending} onPress={submit}>
            {create.isPending ? <ActivityIndicator color="#FFFFFF" /> : <AppText variant="emphasis" style={{ color: '#FFFFFF' }}>{t('alert.create')}</AppText>}
          </Pressable>
        </View>

        <View style={{ gap: 8 }}>
          <AppText variant="emphasis">{t('alert.active')}</AppText>
          {(alerts.data ?? []).length === 0 ? (
            <View style={{ alignItems: 'center', gap: 4, paddingVertical: 8 }}>
              <Illustration name="empty-alerts" style={{ width: 88 }} />
              <AppText variant="body" color="muted" style={{ textAlign: 'center' }}>{t('alert.empty')}</AppText>
            </View>
          ) : (
            <View style={{ borderTopWidth: 1, borderTopColor: c.border }}>
              {(alerts.data ?? []).map((a) => (
                <View key={a.id} style={[styles.alertRow, { borderBottomColor: c.border }]}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <AppText variant="bodyMedium" tabular>{money(Number(a.targetPrice))}</AppText>
                    <AppText variant="caption" color="muted">{t(a.direction === 'ABOVE' ? 'alert.above' : 'alert.below')}</AppText>
                  </View>
                  <Pressable hitSlop={8} onPress={() => remove.mutate(a.id, { onError: () => toast.show(t('alert.deleteFailed')) })}>
                    <AppText variant="bodyMedium" style={{ color: c.down }}>{t('alert.delete')}</AppText>
                  </Pressable>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingLeft: 16, paddingRight: 8 },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  card: { borderRadius: 16, padding: 16, gap: 12 },
  inputBox: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 52, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1 },
  input: { flex: 1, minWidth: 0, fontSize: 20, fontWeight: '600' },
  submit: { height: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  alertRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1 },
});
