import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

export function Action({ title, onPress, disabled, secondary }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled }}
    disabled={disabled} onPress={onPress} style={({ pressed }) => [
      s.action, secondary && s.secondary, disabled && s.disabled, pressed && s.pressed,
    ]}><Text style={[s.actionText, secondary && s.secondaryText]}>{title}</Text></Pressable>;
}

export function Field({ label, ...props }) {
  return <View style={s.field}><Text style={s.label}>{label}</Text>
    <TextInput accessibilityLabel={label} style={s.input} {...props} /></View>;
}

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f6f7f3' },
  content: { padding: 24, gap: 16, width: '100%', maxWidth: 580, alignSelf: 'center' },
  heading: { color: '#17251f', fontSize: 32, fontWeight: '700' },
  detail: { color: '#384b41', fontSize: 17 },
  field: { gap: 6 }, label: { color: '#263b30', fontSize: 17, fontWeight: '600' },
  input: { backgroundColor: '#fff', color: '#17251f', borderColor: '#839487', borderWidth: 1,
    borderRadius: 12, minHeight: 48, padding: 12, fontSize: 17 },
  action: { minHeight: 48, padding: 14, borderRadius: 12, backgroundColor: '#21513a', justifyContent: 'center' },
  actionText: { textAlign: 'center', color: '#fff', fontSize: 17, fontWeight: '600' },
  secondary: { backgroundColor: '#e3ebe4' }, secondaryText: { color: '#173e29' },
  disabled: { opacity: 0.48 }, pressed: { opacity: 0.78 },
});
