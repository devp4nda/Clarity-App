import type { ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';

export const color = {
  paper: '#F4F7F3',
  surface: '#FFFFFF',
  ink: '#182E25',
  muted: '#4C5D52',
  line: '#D4DFD6',
  mint: '#E4F0E4',
  green: '#193F30',
  pale: '#CBE2CF',
  error: '#922D2B',
};

export function Button({
  label,
  onPress,
  secondary = false,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  secondary?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        secondary && styles.secondary,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Text style={[styles.buttonLabel, secondary && styles.secondaryLabel]}>
        {label}
      </Text>
    </Pressable>
  );
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...props}
        accessibilityLabel={label}
        placeholderTextColor={color.muted}
        style={styles.input}
      />
    </View>
  );
}

export function Choices<T extends string>({
  label,
  value,
  items,
  onChange,
}: {
  label: string;
  value: T;
  items: readonly (readonly [T, string])[];
  onChange: (item: T) => void;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.choices}>
        {items.map(([id, title]) => (
          <Pressable
            key={id}
            accessibilityRole="radio"
            accessibilityState={{ selected: value === id }}
            onPress={() => onChange(id)}
            style={({ pressed }) => [
              styles.choice,
              value === id && styles.selected,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.label}>{title}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export function Panel({ children }: { children: ReactNode }) {
  return <View style={styles.panel}>{children}</View>;
}

export function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.body}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.paper },
  content: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 600,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 28,
    gap: 13,
  },
  title: {
    color: color.ink,
    fontSize: 29,
    fontWeight: '700',
    letterSpacing: -0.65,
  },
  heading: { color: color.ink, fontSize: 19, fontWeight: '700', marginTop: 5 },
  body: { color: color.ink, fontSize: 15 },
  label: { color: color.ink, fontSize: 15, fontWeight: '600' },
  note: { color: color.muted, fontSize: 14, lineHeight: 20 },
  large: {
    color: color.ink,
    fontSize: 47,
    fontWeight: '700',
    letterSpacing: -1.4,
    fontVariant: ['tabular-nums'],
  },
  total: {
    color: color.ink,
    fontSize: 29,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  error: { color: color.error, fontSize: 15, lineHeight: 21 },
  panel: {
    backgroundColor: color.surface,
    borderColor: color.line,
    borderWidth: 1,
    borderRadius: 14,
    padding: 15,
    gap: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    columnGap: 12,
    rowGap: 3,
    paddingVertical: 7,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: color.line,
  },
  value: {
    color: color.ink,
    fontSize: 15,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    marginLeft: 'auto',
  },
  field: { gap: 5 },
  input: {
    minHeight: 49,
    backgroundColor: color.surface,
    borderWidth: 1,
    borderColor: '#899B8F',
    borderRadius: 10,
    color: color.ink,
    fontSize: 17,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  button: {
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: color.green,
    borderWidth: 1,
    borderColor: color.green,
  },
  buttonLabel: {
    color: color.surface,
    fontWeight: '700',
    fontSize: 15,
    textAlign: 'center',
  },
  secondary: { backgroundColor: color.surface, borderColor: '#819488' },
  secondaryLabel: { color: color.green },
  pressed: { opacity: 0.75 },
  disabled: { opacity: 0.55 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: {
    justifyContent: 'center',
    minHeight: 48,
    borderWidth: 1,
    borderColor: '#819488',
    borderRadius: 9,
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: color.surface,
  },
  selected: { backgroundColor: color.mint, borderColor: color.green },
});
