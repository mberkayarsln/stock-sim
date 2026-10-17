import { OrderRejectedSheet } from '@/orders/order-rejected-sheet';
import { MarketClosedCard } from '@/components/market-closed-card';
import { OptionBuyRiskBox, OptionCloseResultBox } from '@/options/option-risk-box';
import { breakEven, optionTitle } from '@/format/option';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleProp, StyleSheet, TextInput, View, ViewStyle } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { useToast } from '@/components/toast';
import { formatNumber, currencySymbol, pct } from '@/format/money';
import { useTranslation } from 'react-i18next';
import { TipCard } from '@/components/tip-card';
import { i18n } from '@/i18n';
import { useEntitlements, useInstrument, useOptionDetail, usePlaceOrder, usePortfolio, usePositions, useQuote } from '@/api/hooks';
import { QuotaPips } from '@/pro/quota-pips';
import { proFeatureOf } from '@/pro/pro-error';
import { useProGate } from '@/pro/pro-gate';
import { COMMISSION_RATE, OPTION_COMMISSION } from '@/api/config';
import { useLiveOptionQuote, useLivePrice } from '@/ws/price-store';
import { useSymbolSubscription } from '@/ws/use-symbol-subscription';
import { withLiveQuote } from '@/options/live-quote';
import { OrderSide, OrderType, TimeInForce } from '@/api/types';
import { GuideSafe, GuideTarget } from '@/guide/guide-target';
import { useTaskGuide } from '@/guide/task-guide';
import { useFinishGuide } from '@/guide/use-finish-guide';

const REJECT_REASON_KEYS = {
  'Insufficient funds': 'order.reasonFunds',
  'Insufficient position': 'order.reasonPosition',
  'No market price available': 'order.reasonNoPrice',
} as const;

function rejectReasonText(reason: string): string {
  const key = REJECT_REASON_KEYS[reason as keyof typeof REJECT_REASON_KEYS];
  return key ? i18n.t(key) : reason;
}

const HOLD_DELAY_MS = 400;
const HOLD_INTERVAL_MS = 90;
const FAST_AFTER_STEPS = 15;

function RepeatButton({ onStep, onFastStep, disabled, style, children }: { onStep: () => void; onFastStep: () => void; disabled?: boolean; style: StyleProp<ViewStyle>; children: React.ReactNode }) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const steps = useRef(0);

  const stop = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };

  const repeat = () => {
    steps.current += 1;
    if (steps.current > FAST_AFTER_STEPS) onFastStep();
    else onStep();
    timer.current = setTimeout(repeat, HOLD_INTERVAL_MS);
  };

  useEffect(() => stop, []);
  useEffect(() => {
    if (disabled) stop();
  }, [disabled]);

  return (
    <Pressable
      disabled={disabled}
      style={[style, disabled ? { opacity: 0.4 } : null]}
      onPressIn={() => {
        stop();
        steps.current = 0;
        onStep();
        timer.current = setTimeout(repeat, HOLD_DELAY_MS);
      }}
      onPressOut={stop}
    >
      {children}
    </Pressable>
  );
}

export default function OrderScreen() {
  const theme = useTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id: string; side?: string }>();
  const id = params.id;
  const toast = useToast();
  const { t } = useTranslation();

  const instrumentQ = useInstrument(id);
  const item = instrumentQ.data;
  const symbol = item?.symbol;
  const currency = item?.currency ?? 'USD';
  const sym = currencySymbol(currency);

  const option = item?.option ?? null;
  const optionQ = useOptionDetail(option ? symbol : undefined);
  const liveOption = useLiveOptionQuote(option ? symbol : undefined);
  useSymbolSubscription(option && symbol ? [symbol] : []);
  const optionData = optionQ.data ? withLiveQuote(optionQ.data, liveOption) : undefined;
  const entitlements = useEntitlements();
  const openProGate = useProGate((s) => s.open);
  const quote = useQuote(option ? undefined : symbol);
  const live = useLivePrice(symbol);
  const portfolio = usePortfolio();
  const positions = usePositions();
  const place = usePlaceOrder();
  const finishGuide = useFinishGuide();

  const [side, setSide] = useState<OrderSide>(params.side === 'SELL' ? 'SELL' : 'BUY');
  const [type, setType] = useState<OrderType>('MARKET');
  const [tif, setTif] = useState<TimeInForce>('DAY');
  const [rejection, setRejection] = useState<string | null>(null);
  const [qtyText, setQtyText] = useState('1');
  const rawQty = Number.parseInt(qtyText, 10) || 0;
  const qtyCap = useRef(Number.POSITIVE_INFINITY);
  const stepQty = (delta: number) =>
    setQtyText((text) => String(Math.min(qtyCap.current, Math.max(1, (Number.parseInt(text, 10) || 0) + delta))));
  const [limitInput, setLimit] = useState('');
  const limit = limitInput.trim().replace(',', '.');

  if (!item) {
    return <View style={{ flex: 1, backgroundColor: c.bg }} />;
  }

  const multiplier = item.multiplier ?? 1;
  const optionPrice = Number((side === 'BUY' ? optionData?.ask : optionData?.bid) ?? 0);
  const lastPrice = option ? optionPrice : Number(live?.price ?? quote.data?.price ?? 0);
  const refPrice = type === 'LIMIT' && Number(limit) > 0 ? Number(limit) : lastPrice;
  const bucket = (portfolio.data?.byCurrency ?? []).find((b) => b.currency === currency);
  const cash = Number(bucket?.cash ?? 0) - Number(bucket?.reserved ?? 0);
  const position = (positions.data ?? []).find((p) => p.instrumentId === id);
  const owned = Number(position?.quantity ?? '0');
  const sellable = Number(position?.available ?? position?.quantity ?? '0');
  const unitCost = option ? refPrice * multiplier + OPTION_COMMISSION : refPrice * (1 + COMMISSION_RATE);
  const maxQty = side === 'BUY' ? (refPrice > 0 ? Math.floor(cash / unitCost) : 0) : sellable;
  const limitKnown = side === 'SELL' || refPrice > 0;
  const cap = limitKnown ? Math.max(1, maxQty) : Number.POSITIVE_INFINITY;
  qtyCap.current = cap;
  const qty = Math.min(rawQty, cap);
  const qtyShown = rawQty > cap ? String(cap) : qtyText;

  const notional = refPrice * qty * multiplier;
  const commission = option ? OPTION_COMMISSION * qty : notional * COMMISSION_RATE;
  const total = side === 'BUY' ? notional + commission : notional - commission;

  const limitInvalid = type === 'LIMIT' && !(Number(limit) > 0);
  const overLimit = limitKnown && qty > maxQty;
  const canSubmit = qty >= 1 && !overLimit && !limitInvalid && !place.isPending;
  const optionLimit = entitlements.data?.options.limit ?? null;
  const optionQuota =
    option && side === 'BUY' && optionLimit !== null
      ? { left: Math.max(0, optionLimit - (entitlements.data?.options.used ?? 0)), total: optionLimit }
      : null;

  const money = (n: number) => `${sym}${formatNumber(n)}`;

  function changeType(v: OrderType) {
    setType(v);
    const g = useTaskGuide.getState().active;
    if (g?.stepId === 'orderLimit' && v === 'LIMIT') {
      useTaskGuide.getState().advance('orderSubmit');
    }
  }

  async function submit() {
    try {
      const order = await place.mutateAsync({
        instrumentId: id,
        side,
        type,
        timeInForce: tif,
        quantity: String(qty),
        limitPrice: type === 'LIMIT' ? limit : undefined,
      });
      if (order.status === 'REJECTED') {
        setRejection(order.rejectReason ? rejectReasonText(order.rejectReason) : '');
        return;
      }
      const g = useTaskGuide.getState().active;
      if (g && g.stepId === 'orderSubmit' && g.side === side && (!g.orderType || g.orderType === type)) {
        let ok = true;
        if (g.type === 'BUY_MORE') ok = owned > 0;
        if (g.type === 'PARTIAL_SELL') ok = qty < owned;
        if (g.type === 'DIVERSIFY') {
          const held = (positions.data ?? []).filter((p) => Number(p.quantity) > 0).length;
          const after = held + (owned > 0 ? 0 : 1);
          const need = g.count ?? 3;
          if (after < need) {
            useTaskGuide.getState().clear();
            toast.show(t('order.diversifyProgress', { after, need }));
            router.back();
            return;
          }
        }
        if (ok) {
          router.back();
          setTimeout(finishGuide, 450);
          return;
        }
      }
      if (order.status === 'FILLED') {
        toast.show(t(option ? (side === 'BUY' ? 'options.buyFilled' : 'options.sellFilled') : side === 'BUY' ? 'order.buyFilled' : 'order.sellFilled', { qty, count: Number(qty) }));
      } else {
        toast.show(t('order.submitted'));
      }
      router.back();
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      const proFeature = proFeatureOf(e);
      if (proFeature) {
        entitlements.refetch();
        openProGate(proFeature);
      } else if (message.startsWith('429 ')) toast.show(t('order.rateLimited'));
      else if (message.includes('Option has expired')) toast.show(t('options.expired'));
      else toast.show(t('order.error', { message }));
    }
  }

  const qtyHint = option
    ? side === 'BUY'
      ? t('options.cashHint', { cash: `${sym}${formatNumber(cash, 0)}`, max: formatNumber(maxQty, 0) })
      : t('options.ownedHint', { count: sellable })
    : side === 'BUY' ? t('order.cashHint', { cash: money(cash), max: maxQty, count: Number(maxQty) }) : sellable < owned ? t('order.sellableHint', { available: formatNumber(sellable, 0), qty: formatNumber(owned, 0) }) : t('order.ownedHint', { qty: formatNumber(owned, 0), count: Number(owned) });
  const tifHint = tif === 'DAY' ? t('order.dayHint') : t('order.gtcHint');

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}>
      <View style={styles.header}>
        <View>
          <AppText variant="section" numberOfLines={1}>
            {option ? (side === 'SELL' ? t('options.closeTitle', { title: optionTitle(option) }) : optionTitle(option)) : t('order.title', { symbol: item.symbol })}
          </AppText>
          <AppText variant="caption" color="muted" tabular>
            {option
              ? t(side === 'BUY' ? 'options.askPrice' : 'options.bidPrice', { price: optionPrice > 0 ? money(optionPrice) : '—' })
              : t('order.lastPrice', { price: lastPrice > 0 ? money(lastPrice) : '—' })}
          </AppText>
        </View>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.close}>
          <AppText style={{ fontSize: 26, color: c.muted, lineHeight: 28 }}>×</AppText>
        </Pressable>
      </View>

      <ScrollView keyboardDismissMode="on-drag" contentContainerStyle={{ padding: 16, paddingTop: 0, gap: 16 }}>
        {option ? null : <TipCard screen="order" />}
        {option ? null : (
        <View style={[styles.sides, { backgroundColor: c.surface }]}>
          {(['BUY', 'SELL'] as const).map((s) => {
            const selected = s === side;
            return (
              <Pressable
                key={s}
                onPress={() => setSide(s)}
                style={[styles.sideBtn, { backgroundColor: selected ? c.raised : 'transparent' }, selected ? theme.segmentShadow : null]}
              >
                <AppText variant="emphasis" style={{ color: selected ? c.text : c.muted }}>{t(s === 'BUY' ? 'common.buy' : 'common.sell')}</AppText>
              </Pressable>
            );
          })}
        </View>
        )}

        <View>
          <Row border label={t('order.orderType')}>
            <GuideTarget step="orderLimit">
              <MiniSeg options={[{ v: 'MARKET', l: t('order.market') }, { v: 'LIMIT', l: t('order.limit') }]} value={type} onChange={(v) => changeType(v as OrderType)} />
            </GuideTarget>
          </Row>
          <Row border label={t('order.duration')} hint={tifHint}>
            <MiniSeg options={[{ v: 'DAY', l: t('order.day') }, { v: 'GTC', l: 'GTC' }]} value={tif} onChange={(v) => setTif(v as TimeInForce)} />
          </Row>
          <Row border label={option ? t('options.contractsLabel') : t('order.quantity')} hint={qtyHint} hintError={overLimit}>
            <View style={styles.stepper}>
              <RepeatButton onStep={() => stepQty(-1)} onFastStep={() => stepQty(-10)} disabled={qty <= 1} style={[styles.stepBtn, { borderColor: c.border }]}>
                <AppText style={{ fontSize: 20, color: c.text }}>−</AppText>
              </RepeatButton>
              <TextInput
                value={qtyShown}
                onChangeText={(text) => {
                  const digits = text.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 7);
                  setQtyText(digits && Number(digits) > cap ? String(cap) : digits);
                }}
                onBlur={() => setQtyText((text) => String(Math.max(1, Number.parseInt(text, 10) || 0)))}
                keyboardType="number-pad"
                returnKeyType="done"
                selectTextOnFocus
                style={[styles.qtyInput, { color: c.text }]}
              />
              <RepeatButton onStep={() => stepQty(1)} onFastStep={() => stepQty(10)} disabled={qty >= cap} style={[styles.stepBtn, { borderColor: c.border }]}>
                <AppText style={{ fontSize: 20, color: c.text }}>+</AppText>
              </RepeatButton>
            </View>
          </Row>
          {type === 'LIMIT' ? (
            <GuideSafe>
              <Row border label={option ? t('options.limitPremium') : t('order.limitPrice')} hint={option ? t('options.perShare') : t('order.last', { price: lastPrice > 0 ? money(lastPrice) : '—' })}>
                <View style={[styles.limitBox, { borderColor: c.border, backgroundColor: c.surface }]}>
                  <AppText style={{ fontSize: 17, color: c.muted }}>{sym}</AppText>
                  <TextInput value={limitInput} onChangeText={setLimit} keyboardType="decimal-pad" placeholder="0" placeholderTextColor={c.muted} style={[styles.limitInput, { color: c.text }]} />
                </View>
              </Row>
            </GuideSafe>
          ) : null}
        </View>

        <MarketClosedCard />

        {option ? (
          <View style={[styles.summary, { backgroundColor: c.surface }]}>
            <SummaryRow label={t('options.premiumLine', { price: money(refPrice), qty: formatNumber(qty, 0) })} value={money(notional)} />
            <SummaryRow label={t('options.commissionLine', { qty: formatNumber(qty, 0) })} value={side === 'BUY' ? money(commission) : `−${money(commission)}`} border />
            <SummaryRow label={side === 'BUY' ? t('order.totalPay') : t('options.estimatedProceeds')} value={money(total)} strong />
          </View>
        ) : (
          <View style={[styles.summary, { backgroundColor: c.surface }]}>
            <SummaryRow label={t('order.estimated')} value={money(notional)} />
            <SummaryRow label={t('order.commission', { rate: pct(formatNumber(COMMISSION_RATE * 100)) })} value={money(commission)} border />
            <SummaryRow label={side === 'BUY' ? t('order.totalPay') : t('order.netProceeds')} value={money(total)} strong />
          </View>
        )}

        {option && side === 'BUY' ? (
          <OptionBuyRiskBox underlying={option.underlying} isCall={option.type === 'CALL'} breakEven={money(breakEven(option, refPrice))} maxLoss={money(total)} />
        ) : null}
        {option && side === 'SELL' && position ? (
          <OptionCloseResultBox
            paid={money(Number(position.avgCost) * multiplier * qty + OPTION_COMMISSION * qty)}
            result={total - (Number(position.avgCost) * multiplier * qty + OPTION_COMMISSION * qty)}
            quantity={qty}
          />
        ) : null}

        <AppText variant="caption" color="muted">
          {option
            ? side === 'SELL'
              ? t('options.indicativeLong')
              : type === 'LIMIT'
                ? t('options.limitBuyNote', { price: money(refPrice) })
                : t('options.marketNote')
            : type === 'MARKET' ? t('order.marketNote') : side === 'BUY' ? t('order.limitBuyNote') : t('order.limitSellNote')}
        </AppText>
      </ScrollView>

      <View style={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: insets.bottom + 16 }}>
        {optionQuota ? (
          <View style={styles.quota}>
            <QuotaPips
              left={optionQuota.left}
              total={optionQuota.total}
              label={optionQuota.left > 0 ? t('pro.quota.optionsLeft', { count: optionQuota.left }) : t('pro.quota.optionsUsed', { total: optionQuota.total })}
            />
          </View>
        ) : null}
        {optionQuota && optionQuota.left === 0 ? (
          <Pressable style={[styles.submit, { backgroundColor: c.brand }]} onPress={() => router.push('/(app)/pro')}>
            <AppText variant="emphasis" style={{ color: '#FFFFFF' }}>{t('pro.quota.optionsUnlimited')}</AppText>
          </Pressable>
        ) : (
          <GuideTarget step="orderSubmit" tint="light">
            <Pressable style={[styles.submit, { backgroundColor: c.brand, opacity: canSubmit ? 1 : 0.4 }]} disabled={!canSubmit} onPress={submit}>
              <AppText variant="emphasis" style={{ color: '#FFFFFF' }}>{side === 'BUY' ? t('order.submitBuy') : t('order.submitSell')}</AppText>
            </Pressable>
          </GuideTarget>
        )}
      </View>
      <OrderRejectedSheet reason={rejection} onClose={() => setRejection(null)} />
    </View>
  );
}

function Row({ label, hint, hintError, border, children }: { label: string; hint?: string; hintError?: boolean; border?: boolean; children: React.ReactNode }) {
  const theme = useTheme();
  return (
    <View style={[styles.row, border ? { borderBottomWidth: 1, borderBottomColor: theme.colors.border } : null]}>
      <View style={{ flex: 1, minWidth: 0, paddingRight: 16 }}>
        <AppText variant="body">{label}</AppText>
        {hint ? (
          <AppText variant="caption" color={hintError ? undefined : 'muted'} tabular style={hintError ? { color: theme.colors.down, fontWeight: '600' } : null}>
            {hint}
          </AppText>
        ) : null}
      </View>
      {children}
    </View>
  );
}

function MiniSeg({ options, value, onChange }: { options: { v: string; l: string }[]; value: string; onChange: (v: string) => void }) {
  const theme = useTheme();
  const c = theme.colors;
  return (
    <View style={[styles.miniSeg, { backgroundColor: c.surface }]}>
      {options.map((o) => {
        const selected = o.v === value;
        return (
          <Pressable key={o.v} onPress={() => onChange(o.v)} style={[styles.miniBtn, selected ? [{ backgroundColor: c.raised }, theme.segmentShadow] : null]}>
            <AppText variant="body" style={{ fontWeight: '500', color: selected ? c.text : c.muted }}>{o.l}</AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

function SummaryRow({ label, value, strong, border }: { label: string; value: string; strong?: boolean; border?: boolean }) {
  const theme = useTheme();
  return (
    <View style={[styles.summaryRow, border ? { borderBottomWidth: 1, borderBottomColor: theme.colors.border } : null]}>
      <AppText variant={strong ? 'emphasis' : 'body'} color={strong ? 'text' : 'muted'}>{label}</AppText>
      <AppText variant={strong ? 'emphasis' : 'bodyMedium'} tabular>{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  quota: { alignItems: 'center', marginBottom: 12 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingLeft: 16, paddingRight: 8 },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  sides: { flexDirection: 'row', borderRadius: 12, padding: 4, gap: 4 },
  sideBtn: { flex: 1, height: 52, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10 },
  miniSeg: { width: 152, height: 44, flexDirection: 'row', borderRadius: 12, padding: 3, gap: 2 },
  miniBtn: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 9 },
  stepper: { flexDirection: 'row', alignItems: 'center', width: 152, gap: 4 },
  qtyInput: { flex: 1, minWidth: 0, textAlign: 'center', fontSize: 17, fontWeight: '600', paddingVertical: 8, fontVariant: ['tabular-nums'] },
  stepBtn: { width: 44, height: 44, borderWidth: 1, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  limitBox: { flexDirection: 'row', alignItems: 'center', gap: 4, width: 152, height: 44, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1 },
  limitInput: { flex: 1, minWidth: 0, textAlign: 'right', fontSize: 17, fontWeight: '600' },
  summary: { borderRadius: 16, paddingHorizontal: 16 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 11 },
  submit: { width: '100%', height: 52, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
