import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from '@/components/app-text';
import { direction, formatNumber } from '@/format/money';
import { trendColor } from '@/theme/trend';

function Line({ label, hint, value, valueColor }: { label: string; hint: string; value: string; valueColor?: string }) {
  return (
    <View style={styles.line}>
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <AppText variant="body">{label}</AppText>
        <AppText variant="caption" color="muted" style={{ lineHeight: 18 }}>{hint}</AppText>
      </View>
      <AppText variant="body" tabular style={[{ fontWeight: '600' }, valueColor ? { color: valueColor } : null]}>{value}</AppText>
    </View>
  );
}

export function OptionBuyRiskBox({ underlying, isCall, breakEven, maxLoss }: { underlying: string; isCall: boolean; breakEven: string; maxLoss: string }) {
  const { colors: c } = useTheme();
  const { t } = useTranslation();
  return (
    <View style={[styles.box, { backgroundColor: c.info }]}>
      <Line label={t('options.breakEven')} hint={t(isCall ? 'options.breakEvenCall' : 'options.breakEvenPut', { symbol: underlying })} value={breakEven} />
      <Line label={t('options.maxLoss')} hint={t('options.maxLossHint')} value={maxLoss} />
      <View style={[styles.rule, { backgroundColor: c.infoLine }]} />
      <AppText variant="caption" color="muted" style={{ lineHeight: 18 }}>{t('options.expiryNote')}</AppText>
    </View>
  );
}

export function OptionCloseResultBox({ paid, result, quantity }: { paid: string; result: number; quantity: number }) {
  const { colors: c } = useTheme();
  const { t } = useTranslation();
  const dir = direction(result, 2);
  return (
    <View style={[styles.box, { backgroundColor: c.info }]}>
      <Line
        label={t('options.estimatedResult')}
        hint={t('options.estimatedResultHint', { paid })}
        value={`${dir === 'up' ? '▲ +' : dir === 'down' ? '▼ −' : ''}$${formatNumber(Math.abs(result))}`}
        valueColor={trendColor(dir, c)}
      />
      <View style={[styles.rule, { backgroundColor: c.infoLine }]} />
      <AppText variant="caption" color="muted" style={{ lineHeight: 18 }}>{t('options.closeNote', { count: quantity })}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: 16, padding: 16, gap: 12 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rule: { height: 1 },
});
