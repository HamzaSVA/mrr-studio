import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Empty, H, ItemCard, st } from '@/components/ui';
import { listFavorites, toggleFavorite, type Listing } from '@/lib/data';

export default function Favoris() {
  const [items, setItems] = useState<Listing[]>([]);
  useFocusEffect(useCallback(() => { listFavorites().then(setItems).catch(() => setItems([])); }, []));
  const drop = async (id: string) => { setItems((l) => l.filter((x) => x.id !== id)); await toggleFavorite(id, false); };
  return (
    <SafeAreaView style={st.screen} edges={['top']}>
      <FlatList
        data={items}
        keyExtractor={(i) => i.id}
        numColumns={2}
        columnWrapperStyle={{ gap: 12 }}
        contentContainerStyle={{ padding: 16, gap: 18 }}
        ListHeaderComponent={<H>Tes favoris</H>}
        ListEmptyComponent={<Empty title="Encore rien de côté" text="Touche le cœur sur une pièce pour la retrouver ici." action="Parcourir les annonces" onPress={() => router.push('/')} />}
        renderItem={({ item }) => <ItemCard item={item} fav onOpen={() => router.push(`/item/${item.id}`)} onFav={() => drop(item.id)} />}
      />
    </SafeAreaView>
  );
}
