import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Btn, Photo, Press, st } from '@/components/ui';
import { getListing, listMessages, myId, sendMessage, type Listing, type Message } from '@/lib/data';
import { C, eur, R } from '@/lib/theme';

export default function Conversation() {
  const { id, buyer } = useLocalSearchParams<{ id: string; buyer: string }>();
  const [item, setItem] = useState<Listing | null>(null);
  const [msgs, setMsgs] = useState<Message[]>([]);
  const [me, setMe] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const list = useRef<FlatList<Message>>(null);

  const load = useCallback(() => listMessages(id, buyer).then(setMsgs).catch(() => {}), [id, buyer]);
  useEffect(() => {
    getListing(id).then(setItem); myId().then(setMe); load();
    const t = setInterval(load, 5000); // rafraîchit la conversation toutes les 5 secondes
    return () => clearInterval(t);
  }, [id, load]);

  const send = async (body: string, offer: number | null = null) => {
    if (!item || !body.trim()) return;
    setText(''); setError('');
    try { await sendMessage(item, buyer, body.trim(), offer); await load(); } catch (e) { setError((e as Error).message); }
  };
  if (!item) return <View style={st.screen} />;
  const iBuy = me === buyer;
  const offers = [0.8, 0.9].map((k) => Math.round(item.price * k)).filter((v, i, a) => v < item.price && a.indexOf(v) === i);

  return (
    <SafeAreaView style={st.screen} edges={['bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
        <Press onPress={() => router.push(`/item/${item.id}`)} style={[st.row, { padding: 10, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: C.line }]}>
          <Photo item={item} style={{ width: 48, height: 48 }} radius={12} />
          <View style={{ flex: 1 }}><Text numberOfLines={1} style={{ fontWeight: '700', color: C.ink }}>{item.title}</Text><Text style={st.meta}>{item.seller_name}</Text></View>
          <Text style={{ fontWeight: '800', color: C.ink }}>{eur(item.price)}</Text>
        </Press>
        <FlatList
          ref={list}
          data={msgs}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ padding: 16, gap: 8 }}
          onContentSizeChange={() => list.current?.scrollToEnd({ animated: true })}
          ListEmptyComponent={<Text style={[st.meta, { textAlign: 'center', marginTop: 24 }]}>Pose ta question ou propose un prix.</Text>}
          renderItem={({ item: m }) => {
            const mine = m.sender === me;
            return (
              <View style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '80%', backgroundColor: mine ? C.grenat : C.soft, borderRadius: R.md, borderBottomRightRadius: mine ? 6 : R.md, borderBottomLeftRadius: mine ? R.md : 6, paddingHorizontal: 14, paddingVertical: 10 }}>
                <Text style={{ color: mine ? '#fff' : C.ink, fontSize: 15.5 }}>{m.body}</Text>
              </View>
            );
          }}
        />
        {error ? <Text accessibilityRole="alert" style={{ color: C.bad, fontWeight: '600', paddingHorizontal: 16 }}>{error}</Text> : null}
        {iBuy && item.status === 'active' ? (
          <View style={[st.row, { paddingHorizontal: 16, paddingBottom: 8, flexWrap: 'wrap' }]}>
            {offers.map((v) => <Press key={v} onPress={() => send(`Je te propose ${v} €.`, v)} style={[st.chip, { backgroundColor: C.letchi }]}><Text style={[st.chipT, { color: C.grenatInk }]}>Proposer {v} €</Text></Press>)}
            <Btn title="Acheter" onPress={() => router.push(`/checkout/${item.id}`)} style={{ minHeight: 40, paddingHorizontal: 16 }} />
          </View>
        ) : null}
        <View style={[st.row, { padding: 10, paddingHorizontal: 16, borderTopWidth: 1, borderTopColor: C.line }]}>
          <TextInput value={text} onChangeText={setText} placeholder="Écris ton message…" placeholderTextColor={C.muted} style={[st.field, { flex: 1, borderRadius: R.pill }]} accessibilityLabel="Ton message" onSubmitEditing={() => send(text)} returnKeyType="send" />
          <Press onPress={() => send(text)} label="Envoyer" style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: C.grenat, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="arrow-up" size={22} color="#fff" /></Press>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
