import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Btn, Empty, H, P, Photo, Pill, Press, st } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { deleteAccount, listOrders, myId, myListings, removeListing, type Listing, type Order } from '@/lib/data';
import { C, eur, R } from '@/lib/theme';

export default function Profil() {
  const { signedIn, demo, email, signOut } = useAuth();
  const [mine, setMine] = useState<Listing[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [me, setMe] = useState<string | null>(null);

  const load = useCallback(() => {
    myId().then(setMe);
    myListings().then(setMine).catch(() => setMine([]));
    listOrders().then(setOrders).catch(() => setOrders([]));
  }, []);
  useFocusEffect(load);

  if (!signedIn) {
    return (
      <SafeAreaView style={[st.screen, st.pad]} edges={['top']}>
        <H>Ton profil</H>
        <Empty title="Connecte-toi" text="Pour vendre, acheter et suivre tes commandes." action="Se connecter" onPress={() => router.push('/connexion')} />
      </SafeAreaView>
    );
  }
  const sales = orders.filter((o) => o.seller === me);
  const sum = (s: Order['status']) => sales.filter((o) => o.status === s).reduce((a, o) => a + o.price, 0);
  const confirmDelete = () => {
    const go = async () => { await deleteAccount(); router.replace('/'); };
    if (Platform.OS === 'web') { go(); return; }
    Alert.alert('Supprimer ton compte ?', 'Tes annonces, messages et favoris seront effacés. Cette action est définitive.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: go },
    ]);
  };
  const row = (label: string, icon: keyof typeof Ionicons.glyphMap, onPress: () => void, danger = false) => (
    <Press onPress={onPress} style={[st.row, { minHeight: 52, justifyContent: 'space-between' }]}>
      <View style={st.row}><Ionicons name={icon} size={20} color={danger ? C.bad : C.ink} /><Text style={{ fontSize: 15.5, color: danger ? C.bad : C.ink, fontWeight: '500' }}>{label}</Text></View>
      <Ionicons name="chevron-forward" size={18} color={C.muted} />
    </Press>
  );

  return (
    <SafeAreaView style={st.screen} edges={['top']}>
      <ScrollView contentContainerStyle={st.pad}>
        <View style={st.row}>
          <Image source={require('../../../assets/dalon/logo-symbole.png')} style={{ width: 60, height: 60, borderRadius: 30 }} />
          <View style={{ flex: 1 }}><H>Ton profil</H><Text style={st.meta}>{demo ? 'Compte de démonstration' : email}</Text></View>
        </View>
        <View style={{ borderRadius: R.lg, backgroundColor: '#32113A', padding: 20, gap: 12 }}>
          <Text style={{ color: '#E9C6D3', fontSize: 12, fontWeight: '700', letterSpacing: 1 }}>PORTE-MONNAIE</Text>
          <View style={{ flexDirection: 'row', gap: 24, alignItems: 'flex-end' }}>
            <View><Text style={{ color: '#fff', fontSize: 34, fontWeight: '800' }}>{eur(sum('done'))}</Text><Text style={{ color: '#E6D9EE', fontSize: 13 }}>Ventes validées</Text></View>
            <View><Text style={{ color: '#D9BCE8', fontSize: 22, fontWeight: '800' }}>{eur(sum('paid'))}</Text><Text style={{ color: '#E6D9EE', fontSize: 13 }}>En attente de remise</Text></View>
          </View>
          <Text style={{ color: '#E6D9EE', fontSize: 13 }}>Les virements vers ta banque arriveront avec l'activation des paiements réels.</Text>
        </View>
        <View style={{ gap: 10 }}>
          <H style={{ fontSize: 20 }}>Mes annonces</H>
          {mine.length ? mine.map((m) => (
            <View key={m.id} style={[st.card, st.row, { padding: 10 }]}>
              <Press onPress={() => router.push(`/item/${m.id}`)} style={[st.row, { flex: 1 }]}>
                <Photo item={m} style={{ width: 60, height: 60 }} radius={14} />
                <View style={{ flex: 1 }}><Text numberOfLines={1} style={{ fontWeight: '700', color: C.ink }}>{m.title}</Text><Text style={st.meta}>{eur(m.price)}</Text></View>
              </Press>
              {m.status === 'sold' ? <Pill text="Vendu" kind="ok" /> : <Press onPress={async () => { await removeListing(m.id); load(); }} label={`Retirer ${m.title}`} style={st.chip}><Text style={st.chipT}>Retirer</Text></Press>}
            </View>
          )) : <Empty title="Ton dressing est vide" text="Mets ta première pièce en vente." action="Vendre une pièce" onPress={() => router.push('/vendre')} />}
        </View>
        <View style={[st.card, { paddingVertical: 4, gap: 0 }]}>
          {row('Mes commandes', 'bag-handle-outline', () => router.push('/commandes'))}
          {!demo ? row('Se déconnecter', 'log-out-outline', () => { signOut(); }) : null}
          {!demo ? row('Supprimer mon compte', 'trash-outline', confirmDelete, true) : null}
        </View>
        <P muted style={{ fontSize: 13 }}>Frais : 5 % + 0,70 € payés par l'acheteur. Le vendeur reçoit 100 % de son prix.</P>
        {demo ? <Btn kind="soft" title="Voir la page de connexion" onPress={() => router.push('/connexion')} /> : null}
      </ScrollView>
    </SafeAreaView>
  );
}
