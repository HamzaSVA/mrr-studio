import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Platform, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar, Btn, Empty, H, P, Photo, Pill, Press, st } from '@/components/ui';
import { blockUser, favoriteIds, getListing, myId, reportListing, toggleFavorite, type Listing } from '@/lib/data';
import { bassinOf, C, eur, fee, R } from '@/lib/theme';

const REASONS = ['Contrefaçon', 'Article interdit', 'Photo ou texte trompeur', 'Comportement du vendeur'];

export default function Fiche() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { width } = useWindowDimensions();
  const [item, setItem] = useState<Listing | null | undefined>(undefined);
  const [fav, setFav] = useState(false);
  const [me, setMe] = useState<string | null>(null);
  const [note, setNote] = useState('');

  useEffect(() => {
    getListing(id).then(setItem);
    favoriteIds().then((s) => setFav(s.has(id)));
    myId().then(setMe);
  }, [id]);

  if (item === undefined) return <View style={st.screen} />;
  if (!item) return <View style={[st.screen, st.pad]}><Empty title="Annonce introuvable" text="Elle a peut-être été retirée." action="Retour à l'accueil" onPress={() => router.replace('/')} /></View>;

  const mine = me === item.seller;
  const w = Math.min(width, 640);
  const toggle = async () => { const on = !fav; setFav(on); try { await toggleFavorite(item.id, on); } catch { router.push('/connexion'); } };
  const report = () => {
    const send = async (r: string) => { try { await reportListing(item.id, r); setNote(`Signalement envoyé : ${r}. Une personne va le lire.`); } catch { router.push('/connexion'); } };
    if (Platform.OS === 'web') return send(REASONS[2]);
    Alert.alert('Signaler cette annonce', 'Choisis le motif.', [...REASONS.map((r) => ({ text: r, onPress: () => send(r) })), { text: 'Annuler', style: 'cancel' as const }]);
  };
  const block = async () => { try { await blockUser(item.seller); router.replace('/'); } catch { router.push('/connexion'); } };

  return (
    <SafeAreaView style={st.screen} edges={['bottom']}>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        {item.photos.length > 1 ? (
          <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} style={{ width: w, alignSelf: 'center' }}>
            {item.photos.map((uri) => <Image key={uri} source={{ uri }} style={{ width: w, aspectRatio: 4 / 5 }} contentFit="cover" accessibilityLabel={item.title} />)}
          </ScrollView>
        ) : <Photo item={item} style={{ width: w, aspectRatio: 4 / 5, alignSelf: 'center' }} radius={0} />}
        <View style={st.pad}>
          <View style={{ gap: 6 }}>
            <View style={[st.row, { alignItems: 'flex-start' }]}>
              <H style={{ flex: 1, fontSize: 26 }}>{item.title}</H>
              <Press onPress={toggle} label={fav ? 'Retirer des favoris' : 'Mettre en favori'} style={[st.heartIn, { backgroundColor: C.soft, shadowOpacity: 0, elevation: 0 }]}>
                <Ionicons name={fav ? 'heart' : 'heart-outline'} size={20} color={C.grenat} />
              </Press>
            </View>
            <View style={[st.row, { alignItems: 'baseline', flexWrap: 'wrap' }]}>
              <Text style={{ fontSize: 30, fontWeight: '800', color: C.grenatInk }}>{eur(item.price)}</Text>
              <Text style={st.meta}>{eur(item.price + fee(item.price))} protection comprise</Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {[`Taille ${item.size}`, item.condition, item.brand].map((t) => <View key={t} style={st.chip}><Text style={st.chipT}>{t}</Text></View>)}
          </View>
          <P>{item.description || 'Pas de description.'}</P>
          <View style={[st.card, st.row]}>
            <Avatar name={item.seller_name} gold={item.seller_is_shop} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '700', color: C.ink }}>{item.seller_name}</Text>
              <Text style={st.meta}>{item.town} ({bassinOf(item.town)})</Text>
            </View>
            {item.seller_is_shop ? <Pill text="Boutique" kind="v" /> : null}
          </View>
          <View style={{ backgroundColor: C.letchi, borderRadius: R.md, padding: 14, gap: 4 }}>
            <Text style={{ fontWeight: '700', color: C.grenatInk }}>Comment tu le récupères</Text>
            <Text style={{ fontSize: 13.5, color: C.ink }}>Main propre sécurisée, point Dalon ou Colissimo. Ton argent reste bloqué tant que tu n'as pas l'article.</Text>
          </View>
          {note ? <Text accessibilityRole="alert" style={{ color: C.ok, fontWeight: '600' }}>{note}</Text> : null}
          {!mine && item.status === 'active' ? (
            <View style={st.row}>
              <Press onPress={report} style={st.chip}><Text style={st.chipT}>Signaler l'annonce</Text></Press>
              <Press onPress={block} style={st.chip}><Text style={st.chipT}>Bloquer ce vendeur</Text></Press>
            </View>
          ) : null}
        </View>
      </ScrollView>
      {mine ? <View style={{ padding: 16 }}><Pill text="C'est ton annonce" kind="v" /></View> : item.status === 'sold' ? <View style={{ padding: 16 }}><Pill text="Déjà vendu" kind="ok" /></View> : (
        <View style={[st.row, { padding: 12, paddingHorizontal: 16, borderTopWidth: 1, borderTopColor: C.line, backgroundColor: '#fff' }]}>
          <Btn kind="ghost" title="Faire une offre" onPress={() => (me ? router.push(`/chat/${item.id}?buyer=${me}`) : router.push('/connexion'))} style={{ flex: 1 }} />
          <Btn title="Acheter" onPress={() => (me ? router.push(`/checkout/${item.id}`) : router.push('/connexion'))} style={{ flex: 1 }} />
        </View>
      )}
    </SafeAreaView>
  );
}
