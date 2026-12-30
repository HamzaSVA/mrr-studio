import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, FlatList, RefreshControl, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar, Btn, Chip, Empty, H, ItemCard, P, Press, st } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { favoriteIds, listListings, toggleFavorite, type Listing } from '@/lib/data';
import { C, CATS, R } from '@/lib/theme';

const ZONES = ["Toute l'île", 'Sud', 'Ouest', 'Nord', 'Est'];

export default function Accueil() {
  const { demo } = useAuth();
  const [items, setItems] = useState<Listing[]>([]);
  const [favs, setFavs] = useState<Set<string>>(new Set());
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('Tout');
  const [zone, setZone] = useState(ZONES[0]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const fade = useRef(new Animated.Value(0)).current;

  const load = useCallback(async () => {
    try {
      setError('');
      const [l, f] = await Promise.all([
        listListings({ q, category: cat === 'Tout' ? undefined : cat, bassin: zone === ZONES[0] ? undefined : zone }),
        favoriteIds(),
      ]);
      setItems(l); setFavs(f);
    } catch (e) { setError((e as Error).message); }
    setLoading(false);
  }, [q, cat, zone]);

  useFocusEffect(useCallback(() => { load(); }, [load]));
  useEffect(() => { Animated.timing(fade, { toValue: 1, duration: 450, useNativeDriver: true }).start(); }, [fade]);

  const fav = async (id: string) => {
    const on = !favs.has(id);
    setFavs((s) => { const n = new Set(s); on ? n.add(id) : n.delete(id); return n; });
    try { await toggleFavorite(id, on); } catch { router.push('/connexion'); }
  };
  const shops = [...new Map(items.filter((i) => i.seller_is_shop).map((i) => [i.seller, i])).values()];
  const picks = items.filter((i) => i.category === 'Bijoux').slice(0, 6);

  const header = (
    <Animated.View style={{ gap: 18, opacity: fade, transform: [{ translateY: fade.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }}>
      <View style={[st.row, { justifyContent: 'space-between' }]}>
        <Image source={require('../../../assets/dalon/logo-nom.png')} style={{ width: 150, height: 30 }} contentFit="contain" contentPosition="left" accessibilityLabel="Dalon" />
        <Press onPress={() => setZone(ZONES[(ZONES.indexOf(zone) + 1) % ZONES.length])} label={`Zone : ${zone}. Changer`} style={[st.chip, st.row, { gap: 6 }]}>
          <Ionicons name="location" size={14} color={C.coral} />
          <Text style={st.chipT}>{zone}</Text>
        </Press>
      </View>
      {demo ? <View style={{ backgroundColor: C.lilas, borderRadius: 16, padding: 12 }}><Text style={{ fontSize: 13, color: C.ink }}><Text style={{ fontWeight: '700' }}>Mode démonstration.</Text> La base n'est pas encore branchée : les annonces sont des exemples.</Text></View> : null}
      {shops.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14 }}>
          {shops.map((s) => (
            <Press key={s.seller} onPress={() => setQ(s.seller_name)} style={{ width: 72, alignItems: 'center', gap: 6 }} label={`Boutique ${s.seller_name}`}>
              <Avatar name={s.seller_name} size={66} gold />
              <Text numberOfLines={1} style={{ fontSize: 12, fontWeight: '600', color: C.ink }}>{s.seller_name}</Text>
            </Press>
          ))}
        </ScrollView>
      ) : null}
      <View style={{ borderRadius: R.lg, backgroundColor: C.soft, overflow: 'hidden' }}>
        <Image source={require('../../../assets/dalon/hero.jpg')} style={{ width: '100%', aspectRatio: 16 / 9 }} contentFit="cover" contentPosition={{ left: '72%' }} accessibilityLabel="Trois jeunes en survêtement dans une rue de cases créoles au coucher du soleil" />
        <View style={{ padding: 18, gap: 10 }}>
          <Text style={{ fontSize: 12, fontWeight: '700', letterSpacing: 1, color: C.grenat }}>SECONDE MAIN · LA RÉUNION</Text>
          <H style={{ fontSize: 32 }}>Le dressing <Text style={{ color: C.grenat }}>de l'île</Text></H>
          <P muted>Sapes, baskets, bijoux. Tu paies dans l'appli, tu récupères près de chez toi.</P>
          <Btn title="Vendre une pièce" icon="add-circle" onPress={() => router.push('/vendre')} style={{ alignSelf: 'flex-start' }} />
        </View>
      </View>
      <View style={[st.field, st.row, { borderRadius: R.pill }]}>
        <Ionicons name="search" size={18} color={C.muted} />
        <TextInput value={q} onChangeText={setQ} placeholder="Marque, pièce, commune…" placeholderTextColor={C.muted} style={{ flex: 1, fontSize: 15.5, color: C.ink, minHeight: 48 }} accessibilityLabel="Rechercher" returnKeyType="search" />
        {q ? <Press onPress={() => setQ('')} label="Effacer la recherche"><Ionicons name="close-circle" size={20} color={C.muted} /></Press> : null}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {['Tout', ...CATS].map((c) => <Chip key={c} label={c} on={cat === c} onPress={() => setCat(c)} />)}
      </ScrollView>
      {picks.length > 1 && cat === 'Tout' && !q ? (
        <View style={{ gap: 10 }}>
          <View style={[st.row, { justifyContent: 'space-between' }]}><H style={{ fontSize: 20 }}>Ça brille</H><Press onPress={() => setCat('Bijoux')}><Text style={{ color: C.grenat, fontWeight: '700' }}>Tout voir</Text></Press></View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
            {picks.map((i) => <View key={i.id} style={{ width: 150 }}><ItemCard item={i} fav={favs.has(i.id)} onOpen={() => router.push(`/item/${i.id}`)} onFav={() => fav(i.id)} /></View>)}
          </ScrollView>
        </View>
      ) : null}
      <View style={[st.row, { justifyContent: 'space-between' }]}>
        <H style={{ fontSize: 20 }}>{zone === ZONES[0] ? "Sur toute l'île" : `Dans le ${zone}`}</H>
        <Text style={st.meta}>{items.length} article{items.length > 1 ? 's' : ''}</Text>
      </View>
      {error ? <Empty title="Ça n'a pas chargé" text={error} action="Réessayer" onPress={load} /> : null}
      {!loading && !error && !items.length ? <Empty title="Rien ne correspond" text="Élargis la zone ou change de catégorie." action="Tout afficher" onPress={() => { setQ(''); setCat('Tout'); setZone(ZONES[0]); }} /> : null}
    </Animated.View>
  );

  return (
    <SafeAreaView style={st.screen} edges={['top']}>
      <FlatList
        data={items}
        keyExtractor={(i) => i.id}
        numColumns={2}
        columnWrapperStyle={{ gap: 12 }}
        contentContainerStyle={{ padding: 16, gap: 18, paddingBottom: 40 }}
        ListHeaderComponent={header}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={C.grenat} />}
        renderItem={({ item }) => <ItemCard item={item} fav={favs.has(item.id)} onOpen={() => router.push(`/item/${item.id}`)} onFav={() => fav(item.id)} />}
      />
    </SafeAreaView>
  );
}
