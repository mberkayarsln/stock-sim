import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { Skeleton } from '@/components/skeleton';
import { useEntitlements, useInstrumentsBySymbols, useOptionDetail, usePositions, useResolveOption } from '@/api/hooks';
import { useProGate } from '@/pro/pro-gate';
import { useToast } from '@/components/toast';
import { useSymbolSubscription } from '@/ws/use-symbol-subscription';
import { useLiveOptionQuote } from '@/ws/price-store';
import { withLiveQuote } from '@/options/live-quote';
import { formatNumber, pct } from '@/format/money';
import { contractLabel, daysToExpiration } from '@/format/option';

const OPTION_LESSON = 'l-15-6';

const usd = (value: string | null) => (value === null ? '—' : `$${formatNumber(value)}`);
const count = (value: number | null) => (value === null ? '—' : formatNumber(value, 0));
const greek = (value: number | null) => (value === null ? '—' : `${value < 0 ? '−' : ''}${formatNumber(Math.abs(value), 4)}`);

export default function OptionContractScreen() {
  const { colors: c } = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { occ } = useLocalSearchParams<{ occ: string }>();
  const detail = useOptionDetail(occ);
  useSymbolSubscription(occ ? [occ] : []);
  const [openGreek, setOpenGreek] = useState<string | null>(null);
  const resolve = useResolveOption();
  const toast = useToast();

  const positions = usePositions();
  const entitlements = useEntitlements();
  const openProGate = useProGate((s) => s.open);
  const held = (positions.data ?? []).find((p) => p.symbol === occ && Number(p.quantity) > 0);

  const sell = () => {
    if (!held) return;
    router.push(`/(app)/order/${held.instrumentId}?side=SELL`);
  };

  const buy = () => {
    if (!occ || resolve.isPending) return;
    resolve.mutate(occ, {
      onSuccess: (inst) => {
        router.push(`/(app)/order/${inst.id}?side=BUY`);
      },
      onError: () => toast.show(t('options.resolveFailed')),
    });
  };
  const live = useLiveOptionQuote(occ);
  const d = detail.data ? withLiveQuote(detail.data, live) : undefined;

  const terms = d ? { underlying: d.underlying, expiration: d.expiration, strike: d.strike, type: d.type } : null;
  const days = d ? daysToExpiration(d.expiration) : 0;
  const underlying = useInstrumentsBySymbols(terms ? [terms.underlying] : []);

  const openUnderlying = () => {
    const stock = underlying.data?.find((i) => i.symbol.toUpperCase() === terms?.underlying.toUpperCase());
    if (!stock) return;
    router.push(`/(app)/instrument/${stock.id}?symbol=${stock.symbol}`);
  };
  const bidSize = d?.bidSize ?? 0;
  const askSize = d?.askSize ?? 0;
  const bidShare = bidSize + askSize > 0 ? bidSize / (bidSize + askSize) : 0.5;

  const stats = d
    ? [
        { l: t('options.last'), v: usd(d.last) },
        { l: t('options.volume'), v: count(d.volume) },
        { l: t('options.previousClose'), v: usd(d.previousClose) },
        { l: t('options.high'), v: usd(d.high) },
        { l: t('options.low'), v: usd(d.low) },
        { l: t('options.openInterest'), v: count(d.openInterest) },
        { l: t('options.mark'), v: usd(d.mark) },
        { l: t('options.impliedVolatility'), v: d.impliedVolatility === null ? '—' : pct(formatNumber(d.impliedVolatility * 100)) },
      ]
    : [];

  const delta = d?.delta ?? null;
  const greeks = d
    ? [
        { l: 'Delta', v: greek(delta), hint: delta === null ? null : t(delta >= 0 ? 'options.deltaUp' : 'options.deltaDown', { v: formatNumber(Math.abs(delta), 2) }) },
        { l: 'Gamma', v: greek(d.gamma), hint: d.gamma === null ? null : t('options.gammaHint', { v: formatNumber(Math.abs(d.gamma), 2) }) },
        { l: 'Theta', v: greek(d.theta), hint: d.theta === null ? null : t('options.thetaHint', { v: formatNumber(Math.abs(d.theta), 2) }) },
        { l: 'Vega', v: greek(d.vega), hint: d.vega === null ? null : t('options.vegaHint', { v: formatNumber(Math.abs(d.vega), 3) }) },
      ]
    : [];

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={styles.top}>
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          {terms ? (
            <AppText variant="section" numberOfLines={1}>
              <AppText variant="section" onPress={openUnderlying} accessibilityRole="link" style={{ textDecorationLine: 'underline' }}>
                {terms.underlying}
              </AppText>
              {` ${contractLabel(terms)}`}
            </AppText>
          ) : (
            <Skeleton width={220} height={22} />
          )}
          {d ? <AppText variant="caption" color="muted">{t('options.daysLeft', { count: days })}</AppText> : null}
        </View>
        <Pressable onPress={() => router.back()} hitSlop={10} style={styles.close} accessibilityLabel={t('common.close')}>
          <Svg width={20} height={20} viewBox="0 0 20 20" fill="none" stroke={c.text} strokeWidth={2} strokeLinecap="round">
            <Path d="M5 5l10 10M15 5L5 15" />
          </Svg>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24, gap: 28 }}>
        <View style={{ gap: 10 }}>
          <View style={styles.sides}>
            <View style={{ gap: 2 }}>
              <AppText variant="caption" color="muted">{t('options.bid')}</AppText>
              <AppText tabular style={[styles.sidePrice, { color: c.up }]}>{d ? usd(d.bid) : '—'}</AppText>
              <AppText variant="caption" color="muted" tabular>{t('options.contracts', { n: count(d?.bidSize ?? null), count: d?.bidSize ?? 0 })}</AppText>
            </View>
            <View style={{ gap: 2, alignItems: 'flex-end' }}>
              <AppText variant="caption" color="muted">{t('options.ask')}</AppText>
              <AppText tabular style={[styles.sidePrice, { color: c.down }]}>{d ? usd(d.ask) : '—'}</AppText>
              <AppText variant="caption" color="muted" tabular>{t('options.contracts', { n: count(d?.askSize ?? null), count: d?.askSize ?? 0 })}</AppText>
            </View>
          </View>
          <View style={styles.bar}>
            <View style={[styles.barPart, { flex: bidShare, backgroundColor: c.up }]} />
            <View style={[styles.barPart, { flex: 1 - bidShare, backgroundColor: c.down }]} />
          </View>
        </View>

        <View style={{ gap: 12 }}>
          <AppText variant="section">{t('options.stats')}</AppText>
          <View style={styles.grid}>
            {stats.map((s) => (
              <View key={s.l} style={styles.cell}>
                <AppText variant="caption" color="muted">{s.l}</AppText>
                <AppText variant="body" tabular>{s.v}</AppText>
              </View>
            ))}
          </View>
        </View>

        <View style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
            <AppText variant="section">Greeks</AppText>
            <AppText variant="caption" color="muted">{t('options.perShare')}</AppText>
          </View>
          <View style={[styles.grid, { rowGap: 20 }]}>
            {greeks.map((g) => (
              <View key={g.l} style={styles.cell}>
                <Pressable
                  disabled={!g.hint}
                  onPress={() => setOpenGreek((cur) => (cur === g.l ? null : g.l))}
                  hitSlop={10}
                  style={styles.greekLabel}
                  accessibilityRole="button"
                  accessibilityLabel={`${g.l}, ${t('options.explain')}`}
                >
                  <AppText variant="caption" color="muted">{g.l}</AppText>
                  {g.hint ? (
                    <Svg width={15} height={15} viewBox="0 0 16 16" fill="none">
                      <Circle cx={8} cy={8} r={7} fill={openGreek === g.l ? c.brand : 'none'} stroke={openGreek === g.l ? c.brand : c.muted} strokeWidth={1.4} />
                      <Path
                        d="M6.1 6.2a1.95 1.95 0 0 1 3.8.5c0 1.3-1.9 1.6-1.9 2.8"
                        stroke={openGreek === g.l ? '#FFFFFF' : c.muted}
                        strokeWidth={1.4}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <Circle cx={8} cy={11.6} r={0.85} fill={openGreek === g.l ? '#FFFFFF' : c.muted} />
                    </Svg>
                  ) : null}
                </Pressable>
                <AppText variant="body" tabular style={{ fontWeight: '500' }}>{g.v}</AppText>
              </View>
            ))}
          </View>
          {(() => {
            const open = greeks.find((g) => g.l === openGreek && g.hint);
            return open ? (
              <Pressable onPress={() => setOpenGreek(null)} style={[styles.greekHint, { backgroundColor: c.info }]}>
                <AppText variant="body" style={{ lineHeight: 21 }}>
                  <AppText variant="body" style={{ fontWeight: '600' }}>{open.l}: </AppText>
                  {open.hint}
                </AppText>
              </Pressable>
            ) : null;
          })()}
        </View>

        <View style={{ gap: 8 }}>
          <Pressable
            onPress={() => (entitlements.data?.limited ? openProGate('LESSONS', { optionLesson: true }) : router.push(`/(app)/lesson/${OPTION_LESSON}`))}
            hitSlop={6}
            style={{ alignSelf: 'flex-start' }}
          >
            <AppText variant="bodyMedium" color="brandText" style={{ fontWeight: '600' }}>{t('options.whatIsOption')}</AppText>
          </Pressable>
          <AppText variant="caption" color="muted">{t('options.indicativeLong')}</AppText>
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
        <Pressable
          style={[styles.trade, { borderColor: c.border, opacity: held ? 1 : 0.4 }]}
          disabled={!held}
          onPress={sell}
        >
          <AppText variant="emphasis">{t('common.sell')}</AppText>
        </Pressable>
        <Pressable
          style={({ pressed }) => [
            styles.trade,
            { backgroundColor: c.brand, borderColor: c.brand, opacity: resolve.isPending || !detail.data ? 0.5 : pressed ? 0.85 : 1 },
          ]}
          disabled={resolve.isPending || !detail.data}
          onPress={buy}
        >
          <AppText variant="emphasis" style={{ color: '#FFFFFF' }}>{t('common.buy')}</AppText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingHorizontal: 16, paddingTop: 20, paddingBottom: 16 },
  close: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  sides: { flexDirection: 'row', justifyContent: 'space-between' },
  sidePrice: { fontSize: 28, fontWeight: '600', letterSpacing: -0.3 },
  bar: { flexDirection: 'row', gap: 4, height: 6 },
  barPart: { height: 6, borderRadius: 3 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 16, columnGap: 12 },
  cell: { width: '31%', gap: 2 },
  greekLabel: { flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start' },
  greekHint: { borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12 },
  footer: { flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingTop: 12 },
  trade: { flex: 1, height: 52, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
