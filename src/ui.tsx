import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
export const C = { bg: '#f4f1ea', card: '#fffdf8', ink: '#14261f', mut: '#7a857f', pri: '#0d6b4e', gold: '#c9973a', red: '#c8372d', line: '#ebe6da' };
export const money = (n: number) => '৳' + Math.round(n || 0).toLocaleString('en-IN');
export const Card = ({ children, style }: any) => <View style={[s.card, style]}>{children}</View>;
export const H = ({ children }: any) => <Text style={s.h}>{children}</Text>;
export const Btn = ({ label, onPress, kind }: { label: string; onPress: () => void; kind?: 'g' | 'wa' | 'r' }) => (
  <TouchableOpacity onPress={onPress} style={[s.btn, kind === 'g' && { backgroundColor: '#e2f1e9' }, kind === 'wa' && { backgroundColor: '#16a34a' }, kind === 'r' && { backgroundColor: '#fbe5e2' }]}>
    <Text style={[s.bt, kind === 'g' && { color: C.pri }, kind === 'r' && { color: C.red }]}>{label}</Text></TouchableOpacity>);
export const Field = ({ label, value, secureTextEntry, ...p }: any) => {
  const [show, setShow] = useState(false);
  return (<View style={{ marginTop: 10 }}><Text style={s.lb}>{label}</Text>
    <View style={{ flexDirection: 'row', alignItems: 'center', position: 'relative' }}>
      <TextInput {...p} value={value ?? ''} secureTextEntry={secureTextEntry && !show} placeholderTextColor={C.mut} style={[s.in, { flex: 1, paddingRight: secureTextEntry ? 44 : 11 }]} />
      {secureTextEntry ? (<TouchableOpacity onPress={() => setShow(!show)} hitSlop={10} accessibilityLabel={show ? 'Hide password' : 'Show password'} style={{ position: 'absolute', right: 6, top: 0, bottom: 0, justifyContent: 'center', paddingHorizontal: 6 }}><Ionicons name={show ? 'eye-off' : 'eye'} size={21} color={show ? C.pri : C.mut} /></TouchableOpacity>) : null}
    </View></View>);
};
export const Chip = ({ label, c }: { label: string; c: string }) => (<Text style={[s.chip, { color: c, backgroundColor: c + '22' }]}>{label}</Text>);
export const s = StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: 20, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: C.line },
  h: { fontSize: 18, fontWeight: '700', color: C.ink, marginBottom: 8 },
  btn: { backgroundColor: C.pri, padding: 13, borderRadius: 14, alignItems: 'center', marginTop: 10 }, bt: { color: '#fff', fontWeight: '700' },
  lb: { fontSize: 12, color: C.mut, marginBottom: 4, fontWeight: '600' }, in: { borderWidth: 1.5, borderColor: C.line, borderRadius: 12, padding: 11, color: C.ink, backgroundColor: C.bg },
  chip: { fontSize: 11, fontWeight: '700', paddingHorizontal: 9, paddingVertical: 3, borderRadius: 99, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10, borderTopWidth: 1, borderTopColor: C.line },
});
