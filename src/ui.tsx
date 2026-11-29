import React, { useEffect, useState, ReactNode } from 'react';
import { Text, TextProps, View, Pressable, TextInput, TextInputProps, ScrollView, ViewStyle, Modal, ActivityIndicator, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { C, F } from './theme';
import { useStore } from './store';

export const T = ({ w = 'r', s = 14, c = C.text, style, ...p }: TextProps & { w?: 'r' | 's' | 'b'; s?: number; c?: string }) => (
  <Text {...p} style={[{ fontFamily: F[w], fontSize: s, color: c }, style]} />
);

export const Btn = ({ label, onPress, kind = 'fill', style, disabled }: { label: string; onPress: () => void; kind?: 'fill' | 'outline' | 'danger' | 'ghost'; style?: ViewStyle; disabled?: boolean }) => (
  <Pressable disabled={disabled} onPress={onPress} style={[{ height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.55 : 1,
    backgroundColor: kind === 'outline' || kind === 'ghost' ? C.white : kind === 'danger' ? C.red : C.primary, borderWidth: kind === 'outline' ? 1.5 : kind === 'ghost' ? 1 : 0, borderColor: kind === 'ghost' ? C.border : C.primary, marginBottom: 10 }, style]}>
    <T w="b" c={kind === 'outline' || kind === 'ghost' ? C.primary : C.white}>{label}</T>
  </Pressable>
);

export const Field = ({ label, hint, ...p }: TextInputProps & { label: string; hint?: string }) => (
  <View style={{ marginBottom: 14 }}>
    <T w="s" s={13} style={{ marginBottom: 6 }} c={C.dark}>{label}</T>
    <TextInput placeholderTextColor="#98A39C" {...p} style={[{ minHeight: 50, borderRadius: 16, borderWidth: 1, borderColor: C.border, backgroundColor: C.white, paddingHorizontal: 16, paddingVertical: 10, fontFamily: F.r, color: C.text }, p.multiline ? { textAlignVertical: 'top', minHeight: 90 } : null]} />
    {hint ? <T s={12} c={C.muted} style={{ marginTop: 4 }}>{hint}</T> : null}
  </View>
);

export const Chip = ({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) => (
  <Pressable onPress={onPress} style={{ paddingHorizontal: 16, height: 38, borderRadius: 19, justifyContent: 'center', marginRight: 8, backgroundColor: active ? C.primary : C.white, borderWidth: 1, borderColor: active ? C.primary : C.border }}>
    <T s={13} w="s" c={active ? C.white : C.text}>{label}</T>
  </Pressable>
);

/** Label kecil kapital di atas judul halaman, mis. "✓ AKUN BERHASIL DIBUAT". */
export const Tag = ({ children, tone = 'green' }: { children: string; tone?: 'green' | 'orange' | 'red' | 'blue' }) => {
  const [bg, fg] = { green: [C.soft, C.primary], orange: [C.orangeSoft, '#C26A12'], red: ['#FBE9E7', '#A33A2E'], blue: ['#EAF0FA', '#2F5D86'] }[tone];
  return <View style={{ alignSelf: 'flex-start', backgroundColor: bg, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6, marginBottom: 12 }}><T w="b" s={11} c={fg} style={{ letterSpacing: 0.5 }}>{children.toUpperCase()}</T></View>;
};

export const IconBtn = ({ name, onPress, dot }: { name: keyof typeof Ionicons.glyphMap; onPress: () => void; dot?: boolean }) => (
  <Pressable onPress={onPress} style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' }}>
    <Ionicons name={name} size={20} color={C.primary} />
    {dot ? <View style={{ position: 'absolute', top: 8, right: 9, width: 9, height: 9, borderRadius: 5, backgroundColor: C.orange }} /> : null}
  </Pressable>
);

export function Screen({ title, onBack, children, footer, scroll = true, tab = false, onRefresh, refreshing }: { title?: string; onBack?: () => void; children: ReactNode; footer?: ReactNode; scroll?: boolean; tab?: boolean; onRefresh?: () => void; refreshing?: boolean }) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={tab ? ['top'] : ['top', 'bottom']}>
      {title ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', height: 56, paddingHorizontal: 16, backgroundColor: C.white, borderBottomWidth: 1, borderColor: C.border }}>
          <View style={{ width: 42 }}>{onBack ? <IconBtn name="chevron-back" onPress={onBack} /> : null}</View>
          <T w="b" s={17} c={C.dark} style={{ flex: 1, textAlign: 'center' }}>{title}</T>
          <View style={{ width: 42 }} />
        </View>
      ) : null}
      {scroll ? <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 32 }} keyboardShouldPersistTaps="handled" refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} /> : undefined}>{children}</ScrollView> : <View style={{ flex: 1, padding: 20 }}>{children}</View>}
      {footer ? <View style={{ padding: 16, paddingBottom: 6, backgroundColor: C.white, borderTopWidth: 1, borderColor: C.border }}>{footer}</View> : null}
    </SafeAreaView>
  );
}

export const Card = ({ children, style, tone }: { children: ReactNode; style?: ViewStyle; tone?: 'soft' | 'cream' | 'orange' | 'red' }) => (
  <View style={[{ backgroundColor: tone === 'soft' ? C.soft : tone === 'cream' ? C.cream : tone === 'orange' ? C.orangeSoft : tone === 'red' ? '#FBE9E7' : C.white, borderRadius: 18, borderWidth: tone ? 0 : 1, borderColor: C.border, padding: 16, marginBottom: 14 }, style]}>{children}</View>
);

export const Row = ({ label, value, bold, color }: { label: string; value: string; bold?: boolean; color?: string }) => (
  <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginBottom: 6 }}>
    <T c={C.muted} s={13} style={{ flexShrink: 1 }}>{label}</T><T w={bold ? 'b' : 's'} s={13} c={color ?? C.dark} style={{ flexShrink: 1, textAlign: 'right' }}>{value}</T>
  </View>
);

export const H1 = ({ children, sub }: { children: string; sub?: string }) => (
  <View style={{ marginBottom: 14 }}><T w="b" s={26} c={C.dark}>{children}</T>{sub ? <T c={C.muted} style={{ marginTop: 6 }}>{sub}</T> : null}</View>
);

export const Radio = ({ options, value, onChange }: { options: string[]; value: string; onChange: (v: string) => void }) => (
  <View style={{ marginBottom: 12 }}>
    {options.map(o => (
      <Pressable key={o} onPress={() => onChange(o)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, marginBottom: 8, borderRadius: 14, borderWidth: 1.5, borderColor: value === o ? C.primary : C.border, backgroundColor: value === o ? C.soft : C.white }}>
        <Ionicons name={value === o ? 'radio-button-on' : 'radio-button-off'} size={22} color={C.primary} /><T w="s" style={{ flex: 1 }}>{o}</T>
      </Pressable>))}
  </View>
);

export const Empty = ({ icon, title, text, children }: { icon: keyof typeof Ionicons.glyphMap; title: string; text: string; children?: ReactNode }) => (
  <View style={{ alignItems: 'center', paddingTop: 40 }}>
    <View style={{ width: 110, height: 110, borderRadius: 55, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}><Ionicons name={icon} size={46} color={C.primary} /></View>
    <T w="b" s={20} c={C.dark}>{title}</T>
    <T c={C.muted} style={{ textAlign: 'center', marginVertical: 8 }}>{text}</T>
    <View style={{ alignSelf: 'stretch', marginTop: 10 }}>{children}</View>
  </View>
);

export const Loading = ({ text = 'Memuat…' }: { text?: string }) => (
  <View style={{ alignItems: 'center', paddingTop: 60 }}><ActivityIndicator color={C.primary} /><T c={C.muted} style={{ marginTop: 10 }}>{text}</T></View>
);

export const LoadError = ({ message, onRetry }: { message: string; onRetry: () => void }) => (
  <Empty icon="cloud-offline-outline" title="Gagal memuat data" text={message}>
    <Btn label="Coba muat ulang" onPress={onRetry} />
  </Empty>
);

export const Sheet = ({ visible, onClose, children }: { visible: boolean; onClose: () => void; children: ReactNode }) => (
  <Modal transparent animationType="slide" visible={visible} onRequestClose={onClose}>
    <Pressable onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(20,40,30,0.55)', justifyContent: 'flex-end' }}>
      <View onStartShouldSetResponder={() => true} style={{ backgroundColor: C.white, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, maxHeight: '90%' }}>{children}</View>
    </Pressable>
  </Modal>
);

export function ToastHost() {
  const { toast } = useStore();
  if (!toast) return null;
  const col = { ok: [C.soft, C.primary], info: ['#EAF0FA', '#2F5D86'], err: ['#FBE9E7', '#A33A2E'], warn: ['#FEEFD9', '#8A5412'] }[toast.kind];
  return (
    <SafeAreaView pointerEvents="none" edges={['top']} style={{ position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: 16 }}>
      <View style={{ marginTop: 8, padding: 14, borderRadius: 16, backgroundColor: col[0], borderWidth: 1, borderColor: col[1] + '33' }}>
        <T w="b" c={col[1]}>{toast.title}</T><T s={13} c={col[1]}>{toast.msg}</T>
      </View>
    </SafeAreaView>
  );
}

export const useCountdown = (sec: number) => {
  const [s, setS] = useState(sec);
  useEffect(() => { const t = setInterval(() => setS(v => (v > 0 ? v - 1 : 0)), 1000); return () => clearInterval(t); }, []);
  return s;
};
export const mmss = (s: number) => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');

export const FoodThumb = ({ tint, size = 64, badge }: { tint: string; size?: number; badge?: string }) => (
  <View style={{ width: size, height: size, borderRadius: 16, backgroundColor: tint, alignItems: 'center', justifyContent: 'center' }}>
    <View style={{ width: size * 0.72, height: size * 0.72, borderRadius: size, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: size * 0.4, height: size * 0.4, borderRadius: size, backgroundColor: '#D58A32' }} />
    </View>
    {badge ? <View style={{ position: 'absolute', top: 4, left: 4, backgroundColor: C.orange, borderRadius: 10, paddingHorizontal: 6, paddingVertical: 1 }}><T w="b" s={10} c="#fff">{badge}</T></View> : null}
  </View>
);

export const ListRow = ({ icon, label, onPress }: { icon: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void }) => (
  <Pressable onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 13 }}>
    <Ionicons name={icon} size={22} color={C.primary} />
    <T w="s" style={{ flex: 1 }}>{label}</T>
    <Ionicons name="chevron-forward" size={18} color={C.muted} />
  </Pressable>
);
