import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { useRef, type ReactNode } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';

import type { Listing } from '@/lib/data';
import { C, eur, R, TINTS } from '@/lib/theme';

export const tap = () => { if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {}); };

// Bouton qui s'enfonce légèrement quand on appuie.
export function Press({ children, onPress, style, label, disabled }: { children: ReactNode; onPress?: () => void; style?: StyleProp<ViewStyle>; label?: string; disabled?: boolean }) {
  const s = useRef(new Animated.Value(1)).current;
  const to = (v: number) => Animated.spring(s, { toValue: v, useNativeDriver: true, speed: 40, bounciness: 6 }).start();
  // La largeur et le placement vont sur la zone tactile, le reste sur la vue animée.
  const f = StyleSheet.flatten(style) ?? {};
  const outer: ViewStyle = { flex: f.flex, alignSelf: f.alignSelf, width: f.width };
  return (
    <Pressable style={outer} accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPressIn={() => to(0.96)} onPressOut={() => to(1)} onPress={() => { tap(); onPress?.(); }}>
      <Animated.View style={[style, f.flex ? { flex: 0 } : null, { transform: [{ scale: s }] }, disabled && { opacity: 0.45 }]}>{children}</Animated.View>
    </Pressable>
  );
}

export function Btn({ title, onPress, kind = 'main', icon, disabled, style }: { title: string; onPress?: () => void; kind?: 'main' | 'soft' | 'ghost'; icon?: keyof typeof Ionicons.glyphMap; disabled?: boolean; style?: StyleProp<ViewStyle> }) {
  const fg = kind === 'main' ? '#fff' : C.grenatInk;
  return (
    <Press onPress={onPress} disabled={disabled} style={[st.btn, kind === 'soft' && { backgroundColor: C.letchi }, kind === 'ghost' && { backgroundColor: '#fff', borderWidth: 1.5, borderColor: C.grenat }, style]}>
      {icon ? <Ionicons name={icon} size={18} color={fg} /> : null}
      <Text style={[st.btnT, { color: fg }]}>{title}</Text>
    </Press>
  );
}

export function Chip({ label, on, onPress }: { label: string; on?: boolean; onPress?: () => void }) {
  return (
    <Press onPress={onPress} style={[st.chip, on && { backgroundColor: C.ink }]}>
      <Text style={[st.chipT, on && { color: '#fff' }]}>{label}</Text>
    </Press>
  );
}

export function H({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text accessibilityRole="header" style={[st.h, style]}>{children}</Text>;
}
export function P({ children, muted, style }: { children: ReactNode; muted?: boolean; style?: StyleProp<TextStyle> }) {
  return <Text style={[st.p, muted && { color: C.muted }, style]}>{children}</Text>;
}

export function Avatar({ name, size = 44, gold }: { name: string; size?: number; gold?: boolean }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, padding: 2.5, backgroundColor: gold ? C.gold : C.grenat }}>
      <View style={{ flex: 1, borderRadius: size / 2, borderWidth: 2, borderColor: '#fff', backgroundColor: C.letchi, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontWeight: '800', color: C.grenatInk, fontSize: size * 0.36 }}>{name.charAt(0).toUpperCase()}</Text>
      </View>
    </View>
  );
}

export function Photo({ item, style, radius = R.md }: { item: Pick<Listing, 'photos' | 'category' | 'id'>; style?: StyleProp<ViewStyle>; radius?: number }) {
  const tint = TINTS[(item.id.charCodeAt(item.id.length - 1) || 0) % TINTS.length];
  return (
    <View style={[{ backgroundColor: tint, borderRadius: radius, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }, style]}>
      {item.photos[0] ? (
        <Image source={{ uri: item.photos[0] }} style={StyleSheet.absoluteFill} contentFit="cover" transition={250} />
      ) : (
        <Text numberOfLines={1} adjustsFontSizeToFit style={{ fontWeight: '800', fontSize: 18, color: 'rgba(29,18,34,.28)', paddingHorizontal: 6 }}>{item.category.slice(0, 1)}{item.category.slice(1, 12)}</Text>
      )}
    </View>
  );
}

export function ItemCard({ item, fav, onOpen, onFav }: { item: Listing; fav: boolean; onOpen: () => void; onFav: () => void }) {
  return (
    <View style={{ flex: 1 }}>
      <Press onPress={onOpen} label={`${item.title}, ${eur(item.price)}`}>
        <Photo item={item} style={{ aspectRatio: 4 / 5 }} />
        <Text style={st.price}>{eur(item.price)}</Text>
        <Text numberOfLines={1} style={st.title}>{item.title}</Text>
        <Text numberOfLines={1} style={st.meta}>{item.brand} · {item.size} · {item.town}</Text>
      </Press>
      {item.seller_is_shop ? <View style={st.tag}><Text style={st.tagT}>Boutique</Text></View> : null}
      <View style={st.heart}>
        <Press onPress={onFav} label={fav ? 'Retirer des favoris' : 'Mettre en favori'} style={st.heartIn}>
          <Ionicons name={fav ? 'heart' : 'heart-outline'} size={19} color={C.grenat} />
        </Press>
      </View>
    </View>
  );
}

export function Empty({ title, text, action, onPress }: { title: string; text: string; action?: string; onPress?: () => void }) {
  return (
    <View style={st.empty}>
      <Text style={[st.h, { fontSize: 22, color: C.grenatInk }]}>{title}</Text>
      <P>{text}</P>
      {action ? <Btn title={action} onPress={onPress} style={{ alignSelf: 'flex-start' }} /> : null}
    </View>
  );
}

export function Pill({ text, kind }: { text: string; kind: 'ok' | 'wait' | 'bad' | 'v' }) {
  const col = { ok: C.ok, wait: C.warn, bad: C.bad, v: C.violet }[kind];
  return <View style={{ alignSelf: 'flex-start', backgroundColor: `${col}22`, borderRadius: R.pill, paddingHorizontal: 10, paddingVertical: 4 }}><Text style={{ color: col, fontWeight: '700', fontSize: 12 }}>{text}</Text></View>;
}

export const st = StyleSheet.create({
  btn: { minHeight: 50, paddingHorizontal: 22, borderRadius: R.pill, backgroundColor: C.grenat, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  btnT: { fontWeight: '700', fontSize: 15.5 },
  chip: { minHeight: 40, paddingHorizontal: 15, borderRadius: R.pill, backgroundColor: C.soft, justifyContent: 'center' },
  chipT: { fontWeight: '600', fontSize: 13.5, color: C.ink },
  h: { fontSize: 28, fontWeight: '800', color: C.ink, letterSpacing: -0.5 },
  p: { fontSize: 15.5, lineHeight: 22, color: C.ink },
  price: { fontSize: 19, fontWeight: '800', color: C.ink, marginTop: 8 },
  title: { fontSize: 15, fontWeight: '600', color: C.ink, marginTop: 2 },
  meta: { fontSize: 12.5, color: C.muted, marginTop: 2 },
  tag: { position: 'absolute', left: 10, top: 10, backgroundColor: '#F1D48B', borderRadius: R.pill, paddingHorizontal: 10, paddingVertical: 4 },
  tagT: { fontSize: 11, fontWeight: '700', color: '#3A2606' },
  heart: { position: 'absolute', right: 8, top: 8 },
  heartIn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', shadowColor: '#1D1222', shadowOpacity: 0.16, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 3 },
  empty: { padding: 24, borderRadius: R.lg, backgroundColor: C.letchi, gap: 10 },
  card: { borderRadius: R.md, borderWidth: 1, borderColor: C.line, backgroundColor: '#fff', padding: 16, gap: 10 },
  field: { minHeight: 50, borderRadius: 16, backgroundColor: C.soft, paddingHorizontal: 16, fontSize: 15.5, color: C.ink },
  label: { fontSize: 13, fontWeight: '700', color: C.ink, marginBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  screen: { flex: 1, backgroundColor: C.bg },
  pad: { padding: 16, gap: 18 },
});
