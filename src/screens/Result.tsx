import React from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C } from '../theme';
import { T, Btn, Card, Row, Screen, Tag } from '../ui';

type Target = { label: string; name: string; params?: any; reset?: boolean };
/** Layar hasil serbaguna (berhasil / ditolak / gagal) — dikonfigurasi lewat route.params. */
export function ResultScreen({ navigation, route }: any) {
  const p = route.params as { title: string; tag?: string; tone?: 'green' | 'orange' | 'red' | 'blue'; heading: string; text?: string; icon?: keyof typeof Ionicons.glyphMap;
    rows?: [string, string][]; notice?: { title: string; text: string; tone?: 'soft' | 'cream' | 'orange' | 'red' }; primary?: Target; secondary?: Target; back?: Target };
  const go = (t: Target) => (t.reset ? navigation.reset({ index: 0, routes: [{ name: t.name, params: t.params }] }) : navigation.navigate(t.name, t.params));
  const tone = p.tone ?? 'green';
  return (
    <Screen title={p.title} onBack={p.back ? () => go(p.back!) : undefined}>
      {p.icon ? <View style={{ alignItems: 'center', marginBottom: 14 }}><View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: tone === 'red' ? '#FBE9E7' : tone === 'orange' ? C.orangeSoft : C.soft, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={p.icon} size={52} color={tone === 'red' ? '#A33A2E' : tone === 'orange' ? '#C26A12' : '#2E8B57'} /></View></View> : null}
      {p.tag ? <Tag tone={tone}>{p.tag}</Tag> : null}
      <T w="b" s={26} c={C.dark}>{p.heading}</T>
      {p.text ? <T c={C.muted} style={{ marginTop: 6, marginBottom: 14 }}>{p.text}</T> : <View style={{ height: 14 }} />}
      {p.rows?.length ? <Card>{p.rows.map(([a, b]) => <Row key={a} label={a} value={b} />)}</Card> : null}
      {p.notice ? <Card tone={p.notice.tone ?? 'soft'}><T w="b" c={C.dark}>{p.notice.title}</T><T s={13} c={C.muted} style={{ marginTop: 4 }}>{p.notice.text}</T></Card> : null}
      {p.primary ? <Btn label={p.primary.label} onPress={() => go(p.primary!)} /> : null}
      {p.secondary ? <Btn kind="outline" label={p.secondary.label} onPress={() => go(p.secondary!)} /> : null}
    </Screen>
  );
}
