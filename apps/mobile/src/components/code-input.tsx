import { forwardRef, useImperativeHandle, useRef } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useTheme } from '@/theme/theme-provider';
import { AppText } from './app-text';

export const CODE_LENGTH = 6;

interface CodeInputProps {
  value: string;
  onChange: (v: string) => void;
  error?: boolean;
  disabled?: boolean;
  onSubmit?: () => void;
  autoFocus?: boolean;
}

export const CodeInput = forwardRef<{ focus: () => void }, CodeInputProps>(function CodeInput(
  { value, onChange, error, disabled, onSubmit, autoFocus = true },
  ref,
) {
  const theme = useTheme();
  const c = theme.colors;
  const input = useRef<TextInput>(null);
  useImperativeHandle(ref, () => ({ focus: () => input.current?.focus() }), []);
  const active = Math.min(value.length, CODE_LENGTH - 1);

  return (
    <Pressable onPress={() => input.current?.focus()} disabled={disabled}>
      <View style={styles.row} pointerEvents="none">
        {Array.from({ length: CODE_LENGTH }, (_, i) => {
          const digit = value[i] ?? '';
          const caret = !disabled && !error && i === active && !digit;
          const borderColor = error ? c.down : caret ? c.brand : c.border;
          return (
            <View key={i} style={[styles.cell, { backgroundColor: c.surface, borderColor, borderWidth: error || caret ? 1.5 : 1 }]}>
              {digit ? (
                <AppText style={[styles.digit, { color: c.text }]}>{digit}</AppText>
              ) : caret ? (
                <View style={[styles.caret, { backgroundColor: c.brand }]} />
              ) : null}
            </View>
          );
        })}
      </View>
      <TextInput
        ref={input}
        value={value}
        onChangeText={(v) => onChange(v.replace(/\D/g, '').slice(0, CODE_LENGTH))}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        maxLength={CODE_LENGTH}
        editable={!disabled}
        autoFocus={autoFocus}
        caretHidden
        returnKeyType="done"
        onSubmitEditing={onSubmit}
        style={styles.hidden}
      />
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  cell: { width: 48, height: 56, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  digit: { fontSize: 24, fontWeight: '600', fontVariant: ['tabular-nums'] },
  caret: { width: 2, height: 26, borderRadius: 1 },
  hidden: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: 0.011, color: 'transparent' },
});
