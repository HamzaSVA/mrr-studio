import { router, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Btn, P, Photo, Press, st } from '@/components/ui';
import { createOrder, getListing, paymentIsPaid, startPayment, type Listing } from '@/lib/data';
import { bassinOf, C, eur, fee, MODES, R } from '@/lib/theme';

// Points de dépôt d'exemple : à remplacer par les vrais commerces partenaires.
const POINTS: Record<string, string[]> = {
  Sud: ['Snack du Front de mer, Saint-Pierre', 'Friperie Ti Kaz, Saint-Louis'],
  Ouest: ['Épicerie du Port', 'Surf shop de Saint-Leu'],
  Nord: ['Lakour Vintage, Saint-Denis'],
  Est: ['Boutique du Marché, Saint-André'],
};

export default function Commande() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [item, setItem] = useState<Listing | null>(null);
  const [mode, setMode] = useState<string>('main');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { getListing(id).then(setItem); }, [id]);
  if (!item) return <View style={st.screen} />;

  const m = MODES.find((x) => x.id === mode)!;
  const points = POINTS[bassinOf(item.town)] ?? [];
  const total = item.price + fee(item.price) + m.cost;

  const pay = async () => {
    setBusy(true); setError('');
    try {
      const point = mode === 'relais' ? points[0] ?? '' : '';
      const pay = await startPayment(item, mode);
      if (pay) {
        // Page de paiement Stripe (mode test). On vérifie le paiement au retour.
        await WebBrowser.openBrowserAsync(pay.url);
        if (!(await paymentIsPaid(pay.session))) { setBusy(false); return setError("Le paiement n'a pas été finalisé. Rien n'a été débité."); }
        await createOrder(item, mode, point, pay.session);
      } else {
        await createOrder(item, mode, point); // Stripe pas encore branché : commande de test.
      }
      router.replace('/commandes');
    } catch (e) { setError((e as Error).message); }
    setBusy(false);
  };

  return (
    <SafeAreaView style={st.screen} edges={['bottom']}>
      <ScrollView contentContainerStyle={st.pad}>
        <View style={[st.card, st.row, { padding: 10 }]}>
          <Photo item={item} style={{ width: 60, height: 60 }} radius={14} />
          <View style={{ flex: 1 }}><Text style={{ fontWeight: '700', color: C.ink }}>{item.title}</Text><Text style={st.meta}>Vendu par {item.seller_name} · {item.town}</Text></View>
        </View>
        <View style={{ gap: 10 }}>
          {MODES.map((x) => {
            const on = mode === x.id;
            return (
              <Press key={x.id} onPress={() => setMode(x.id)} label={`${x.label}, ${x.cost ? eur(x.cost) : 'gratuit'}`} style={{ flexDirection: 'row', gap: 12, padding: 14, borderRadius: R.md, backgroundColor: on ? C.letchi : '#fff', borderWidth: on ? 2 : 1, borderColor: on ? C.grenat : C.line }}>
                <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: C.grenat, alignItems: 'center', justifyContent: 'center', marginTop: 2 }}>{on ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: C.grenat }} /> : null}</View>
                <View style={{ flex: 1 }}><Text style={{ fontWeight: '700', color: C.ink }}>{x.label}</Text><Text style={{ fontSize: 13.5, color: C.ink }}>{x.desc}</Text>{on && x.id === 'relais' && points[0] ? <Text style={[st.meta, { marginTop: 4 }]}>Retrait : {points[0]} (exemple)</Text> : null}</View>
                <Text style={{ fontWeight: '700', color: C.ink }}>{x.cost ? eur(x.cost) : 'Gratuit'}</Text>
              </Press>
            );
          })}
        </View>
        <View style={st.card}>
          {[['Article', eur(item.price)], ['Protection acheteur (5 % + 0,70 €)', eur(fee(item.price))], ['Remise', m.cost ? eur(m.cost) : 'Gratuit']].map(([a, b]) => (
            <View key={a} style={[st.row, { justifyContent: 'space-between' }]}><Text style={{ color: C.ink, flex: 1 }}>{a}</Text><Text style={{ color: C.ink }}>{b}</Text></View>
          ))}
          <View style={[st.row, { justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: C.line, paddingTop: 10 }]}><Text style={{ fontWeight: '800', fontSize: 19, color: C.ink }}>Total</Text><Text style={{ fontWeight: '800', fontSize: 19, color: C.ink }}>{eur(total)}</Text></View>
        </View>
        {error ? <Text accessibilityRole="alert" style={{ color: C.bad, fontWeight: '600' }}>{error}</Text> : null}
        <Btn title={busy ? 'Un instant…' : `Payer ${eur(total)}`} onPress={pay} disabled={busy} />
        <P muted style={{ fontSize: 13 }}>Paiement en mode test : aucune somme réelle n'est débitée. Le vendeur reçoit 100 % du prix de l'article.</P>
      </ScrollView>
    </SafeAreaView>
  );
}
