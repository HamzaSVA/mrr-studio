import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Empty, H, Photo, Press, st } from '@/components/ui';
import { listThreads, type Thread } from '@/lib/data';
import { C, eur } from '@/lib/theme';

export default function Messages() {
  const [threads, setThreads] = useState<Thread[]>([]);
  useFocusEffect(useCallback(() => { listThreads().then(setThreads).catch(() => setThreads([])); }, []));
  return (
    <SafeAreaView style={st.screen} edges={['top']}>
      <FlatList
        data={threads}
        keyExtractor={(t) => `${t.listing.id}|${t.buyer}`}
        contentContainerStyle={{ padding: 16, gap: 10 }}
        ListHeaderComponent={<H style={{ marginBottom: 8 }}>Messages</H>}
        ListEmptyComponent={<Empty title="Aucune conversation" text="Ouvre une annonce et fais une offre ou pose une question au vendeur." action="Voir les annonces" onPress={() => router.push('/')} />}
        renderItem={({ item: t }) => (
          <Press onPress={() => router.push(`/chat/${t.listing.id}?buyer=${t.buyer}`)} style={[st.card, st.row, { padding: 10 }]}>
            <Photo item={t.listing} style={{ width: 60, height: 60 }} radius={14} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '700', color: C.ink }}>{t.listing.seller_name}</Text>
              <Text numberOfLines={1} style={st.meta}>{t.last.body}</Text>
            </View>
            <Text style={{ fontWeight: '800', color: C.ink }}>{eur(t.listing.price)}</Text>
          </Press>
        )}
      />
    </SafeAreaView>
  );
}
