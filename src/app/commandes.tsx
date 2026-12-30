import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';

import { Btn, Empty, H, Pill, st } from '@/components/ui';
import { listOrders, myId, openDispute, validateCode, type Order } from '@/lib/data';
import { C, eur, MODES, R } from '@/lib/theme';

const STATUS = { paid: ['wait', 'En attente de remise'], done: ['ok', 'Terminée'], issue: ['bad', 'Litige ouvert'] } as const;

function Card({ o, me, reload }: { o: Order; me: string | null; reload: () => void }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const buying = o.buyer === me;
  const check = async () => { if (await validateCode(o.id, code.trim())) reload(); else setError("Ce code ne correspond pas. Redemande-le à l'acheteur."); };
  return (
    <View style={st.card}>
      <View style={[st.row, { justifyContent: 'space-between', alignItems: 'flex-start' }]}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '700', color: C.ink }}>{o.title}</Text>
          <Text style={st.meta}>{buying ? 'Achat' : 'Vente'} · {MODES.find((m) => m.id === o.mode)?.label}{o.point ? ` · ${o.point}` : ''}</Text>
        </View>
        <Pill text={STATUS[o.status][1]} kind={STATUS[o.status][0]} />
      </View>
      {o.status === 'paid' && buying ? (
        <>
          <View style={{ backgroundColor: C.letchi, borderRadius: R.md, padding: 16, alignItems: 'center', gap: 4 }}>
            <Text style={st.meta}>Ton code de remise</Text>
            <Text style={{ fontSize: 40, fontWeight: '800', letterSpacing: 10, color: C.grenatInk }}>{o.code ?? '····'}</Text>
            <Text style={{ fontSize: 13.5, color: C.ink, textAlign: 'center' }}>Donne-le au vendeur une fois l'article vérifié.</Text>
          </View>
          <Btn kind="ghost" title="J'ai un problème" onPress={async () => { await openDispute(o.id); reload(); }} />
        </>
      ) : null}
      {o.status === 'paid' && !buying ? (
        <View style={{ gap: 8 }}>
          <Text style={st.label}>Code donné par l'acheteur</Text>
          <View style={st.row}>
            <TextInput value={code} onChangeText={setCode} keyboardType="number-pad" maxLength={4} placeholder="4 chiffres" placeholderTextColor={C.muted} style={[st.field, { flex: 1 }]} />
            <Btn title="Valider" onPress={check} />
          </View>
          {error ? <Text accessibilityRole="alert" style={{ color: C.bad, fontWeight: '600' }}>{error}</Text> : null}
        </View>
      ) : null}
      {o.status === 'issue' ? <Text style={{ fontSize: 13.5, color: C.ink }}>Le paiement est gelé. L'équipe regarde les messages et tranche sous 48 heures.</Text> : null}
      <View style={[st.row, { justifyContent: 'space-between' }]}>
        <Text style={{ color: C.ink, fontWeight: '700' }}>{buying ? 'Total payé' : 'Tu reçois'}</Text>
        <Text style={{ color: C.ink, fontWeight: '700' }}>{eur(buying ? o.price + o.fee + o.shipping : o.price)}</Text>
      </View>
    </View>
  );
}

export default function Commandes() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [me, setMe] = useState<string | null>(null);
  const load = useCallback(() => { myId().then(setMe); listOrders().then(setOrders).catch(() => setOrders([])); }, []);
  useFocusEffect(load);
  return (
    <ScrollView style={st.screen} contentContainerStyle={st.pad}>
      {orders.length ? orders.map((o) => <Card key={o.id} o={o} me={me} reload={load} />) : (
        <>
          <H>Commandes</H>
          <Empty title="Pas encore de commande" text="Tes achats et tes ventes apparaîtront ici, avec le code de remise." action="Voir les annonces" onPress={() => router.replace('/')} />
        </>
      )}
    </ScrollView>
  );
}
