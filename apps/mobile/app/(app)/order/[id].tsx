import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  useConfig,
  useInstrument,
  usePlaceOrder,
  usePortfolio,
  usePositions,
} from '@/api/hooks';
import { OrderSide, OrderType, TimeInForce } from '@/api/types';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { Card } from '@/components/card';
import { Button } from '@/components/button';
import { Input } from '@/components/input';
import { SegmentControl } from '@/components/segment-control';
import { useToast } from '@/components/toast';
import { formatMoney } from '@/format/money';

export default function OrderScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id: string; side?: string }>();
  const id = params.id;

  const instrument = useInstrument(id);
  const config = useConfig();
  const portfolio = usePortfolio();
  const positions = usePositions();
  const place = usePlaceOrder();
  const toast = useToast();

  const [side, setSide] = useState<OrderSide>(
    params.side === 'SELL' ? 'SELL' : 'BUY',
  );
  const [type, setType] = useState<OrderType>('MARKET');
  const [tif, setTif] = useState<TimeInForce>('DAY');
  const [qty, setQty] = useState(1);
  const [limitPrice, setLimitPrice] = useState('');

  const item = instrument.data;
  if (instrument.isLoading || !item) {
    return (
      <View style={[styles.center, { backgroundColor: theme.colors.bg }]}>
        <ActivityIndicator />
      </View>
    );
  }

  const currency = item.currency;
  const rate = Number(config.data?.commissionRate ?? '0.001');
  const lastPrice = Number(item.lastPrice ?? '0');
  const refPrice =
    type === 'LIMIT' && Number(limitPrice) > 0 ? Number(limitPrice) : lastPrice;

  const cash = Number(
    portfolio.data?.byCurrency.find((c) => c.currency === currency)?.cash ?? '0',
  );
  const positionQty = Number(
    positions.data?.find((p) => p.instrumentId === id)?.quantity ?? '0',
  );
  const maxQty =
    side === 'BUY'
      ? refPrice > 0
        ? Math.floor(cash / (refPrice * (1 + rate)))
        : 0
      : Math.floor(positionQty);

  const notional = refPrice * qty;
  const commission = notional * rate;
  const total = side === 'BUY' ? notional + commission : notional - commission;

  const limitInvalid = type === 'LIMIT' && !(Number(limitPrice) > 0);
  const canSubmit = qty >= 1 && !limitInvalid && !place.isPending;

  async function submit() {
    try {
      const order = await place.mutateAsync({
        instrumentId: id,
        side,
        type,
        timeInForce: tif,
        quantity: String(qty),
        limitPrice: type === 'LIMIT' ? limitPrice : undefined,
      });
      if (order.status === 'REJECTED') {
        toast.show(
          `Emir reddedildi${
            order.rejectReason ? `: ${order.rejectReason}` : ''
          }`,
        );
        return;
      }
      toast.show('Emir iletildi · sonraki fiyat güncellemesinde gerçekleşir');
      router.back();
    } catch (e) {
      toast.show(`Hata: ${String(e)}`);
    }
  }

  const qtyHelper =
    side === 'BUY'
      ? `Nakit ${formatMoney(cash, currency)} · en fazla ${maxQty} adet`
      : `Portfoyde ${maxQty} adet`;

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.colors.bg, paddingTop: insets.top + 8 },
      ]}
    >
      <View style={styles.header}>
        <View>
          <AppText variant="section">{item.symbol} emri</AppText>
          <AppText variant="caption" color="muted" tabular>
            Son fiyat {item.lastPrice ? formatMoney(item.lastPrice, currency) : '—'}
          </AppText>
        </View>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <AppText variant="section" color="muted">
            ×
          </AppText>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ gap: 16, paddingBottom: 24 }}>
        <SegmentControl
          options={[
            { label: 'Al', value: 'BUY' },
            { label: 'Sat', value: 'SELL' },
          ]}
          value={side}
          onChange={setSide}
        />

        <View style={styles.formRow}>
          <AppText variant="body">Emir tipi</AppText>
          <SegmentControl
            options={[
              { label: 'Market', value: 'MARKET' },
              { label: 'Limit', value: 'LIMIT' },
            ]}
            value={type}
            onChange={setType}
            height={44}
            style={styles.control}
          />
        </View>

        <View style={styles.formRow}>
          <AppText variant="body">Süre</AppText>
          <SegmentControl
            options={[
              { label: 'Gün', value: 'DAY' },
              { label: 'GTC', value: 'GTC' },
            ]}
            value={tif}
            onChange={setTif}
            height={44}
            style={styles.control}
          />
        </View>

        <View>
          <View style={styles.formRow}>
            <AppText variant="body">Miktar</AppText>
            <View style={styles.stepper}>
              <Pressable
                style={[styles.stepBtn, { borderColor: theme.colors.border }]}
                onPress={() => setQty((q) => Math.max(1, q - 1))}
              >
                <AppText variant="emphasis">−</AppText>
              </Pressable>
              <AppText variant="emphasis" tabular style={styles.qtyValue}>
                {qty}
              </AppText>
              <Pressable
                style={[styles.stepBtn, { borderColor: theme.colors.border }]}
                onPress={() => setQty((q) => q + 1)}
              >
                <AppText variant="emphasis">+</AppText>
              </Pressable>
            </View>
          </View>
          <AppText variant="caption" color="muted" style={{ textAlign: 'right' }}>
            {qtyHelper}
          </AppText>
        </View>

        {type === 'LIMIT' ? (
          <View style={styles.formRow}>
            <AppText variant="body">Limit fiyat</AppText>
            <Input
              value={limitPrice}
              onChangeText={setLimitPrice}
              keyboardType="decimal-pad"
              placeholder="0"
              style={styles.control}
            />
          </View>
        ) : null}

        <Card style={{ gap: 8 }}>
          <SummaryRow label="Tahmini tutar" value={formatMoney(notional, currency)} />
          <SummaryRow label="Komisyon (%0,04)" value={formatMoney(commission, currency)} />
          <SummaryRow
            label={side === 'BUY' ? 'Toplam ödenecek' : 'Tahmini net gelir'}
            value={formatMoney(total, currency)}
            strong
          />
        </Card>

        <AppText variant="caption" color="muted">
          {type === 'MARKET'
            ? 'Piyasa emri, 15 dk gecikmeli veride bir sonraki fiyat güncellemesinde gerçekleşir.'
            : side === 'BUY'
              ? 'Limit emri, fiyat limitine veya altına inince gerçekleşir.'
              : 'Limit emri, fiyat limitine veya üstüne çıkınca gerçekleşir.'}
        </AppText>

        <Button
          title={side === 'BUY' ? 'Alış emrini gönder' : 'Satış emrini gönder'}
          onPress={submit}
          disabled={!canSubmit}
          loading={place.isPending}
        />
      </ScrollView>
    </View>
  );
}

function SummaryRow({
  label,
  value,
  strong,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <View style={styles.summaryRow}>
      <AppText variant={strong ? 'emphasis' : 'body'} color="muted">
        {label}
      </AppText>
      <AppText variant={strong ? 'emphasis' : 'bodyMedium'} tabular>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  formRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  control: { width: 152 },
  stepper: { flexDirection: 'row', alignItems: 'center', width: 152, gap: 8 },
  stepBtn: {
    width: 44,
    height: 44,
    borderWidth: 1,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyValue: { flex: 1, textAlign: 'center' },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between' },
});
