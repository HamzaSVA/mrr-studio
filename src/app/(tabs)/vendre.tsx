import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Btn, Chip, H, P, Press, st } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { createListing } from '@/lib/data';
import { C, CATS, CONDS, eur, fee, SIZES, TOWNS } from '@/lib/theme';

export default function Vendre() {
  const { signedIn } = useAuth();
  const [photos, setPhotos] = useState<string[]>([]);
  const [title, setTitle] = useState('');
  const [brand, setBrand] = useState('');
  const [category, setCategory] = useState(CATS[0]);
  const [size, setSize] = useState('M');
  const [condition, setCondition] = useState(CONDS[2]);
  const [town, setTown] = useState(TOWNS[0]);
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const p = parseFloat(price.replace(',', '.')) || 0;

  const pick = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: 4 - photos.length, quality: 0.6 });
    if (!r.canceled) setPhotos((l) => [...l, ...r.assets.map((a) => a.uri)].slice(0, 4));
  };
  const publish = async () => {
    if (!signedIn) return router.push('/connexion');
    if (!title.trim()) return setError('Ajoute un titre à ton annonce.');
    if (!(p > 0)) return setError('Indique un prix supérieur à 0 €.');
    setBusy(true); setError('');
    try {
      const id = await createListing({ title: title.trim(), brand: brand.trim() || 'Sans marque', category, size, condition, price: p, description: description.trim(), town }, photos);
      setPhotos([]); setTitle(''); setBrand(''); setDescription(''); setPrice('');
      router.push(`/item/${id}`);
    } catch (e) { setError((e as Error).message); }
    setBusy(false);
  };
  const group = (label: string, list: string[], value: string, set: (v: string) => void) => (
    <View>
      <Text style={st.label}>{label}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{list.map((c) => <Chip key={c} label={c} on={value === c} onPress={() => set(c)} />)}</View>
    </View>
  );

  return (
    <SafeAreaView style={st.screen} edges={['top']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={st.pad} keyboardShouldPersistTaps="handled">
          <View><H>Mi vann</H><P muted>Une annonce en moins d'une minute. Vendre est gratuit.</P></View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {photos.length < 4 ? (
              <Press onPress={pick} label="Ajouter une photo" style={{ width: 78, height: 78, borderRadius: 18, backgroundColor: C.grenat, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
                <Ionicons name="camera" size={24} color="#fff" /><Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>Photo</Text>
              </Press>
            ) : null}
            {photos.map((uri, i) => (
              <Press key={uri} onPress={() => setPhotos((l) => l.filter((_, j) => j !== i))} label={`Retirer la photo ${i + 1}`}>
                <Image source={{ uri }} style={{ width: 78, height: 78, borderRadius: 18 }} contentFit="cover" />
              </Press>
            ))}
          </View>
          <P muted style={{ fontSize: 13 }}>Jusqu'à 4 photos. Touche une photo pour la retirer.</P>
          <View><Text style={st.label}>Titre</Text><TextInput value={title} onChangeText={setTitle} placeholder="Ex. Survêtement noir à bandes" placeholderTextColor={C.muted} maxLength={60} style={st.field} /></View>
          <View><Text style={st.label}>Marque</Text><TextInput value={brand} onChangeText={setBrand} placeholder="Sans marque" placeholderTextColor={C.muted} style={st.field} /></View>
          {group('Catégorie', CATS, category, setCategory)}
          {group('Taille', SIZES, size, setSize)}
          {group('État', CONDS, condition, setCondition)}
          {group('Commune', TOWNS, town, setTown)}
          <View><Text style={st.label}>Description</Text><TextInput value={description} onChangeText={setDescription} placeholder="Défauts, coupe, raison de la vente…" placeholderTextColor={C.muted} multiline style={[st.field, { minHeight: 90, paddingTop: 14, textAlignVertical: 'top' }]} /></View>
          <View><Text style={st.label}>Prix en euros</Text><TextInput value={price} onChangeText={setPrice} placeholder="0" placeholderTextColor={C.muted} keyboardType="decimal-pad" style={[st.field, { fontSize: 26, fontWeight: '800', minHeight: 60 }]} /></View>
          <View style={{ backgroundColor: C.lilas, borderRadius: 18, padding: 14, gap: 2 }}>
            <Text style={{ fontWeight: '700', color: C.ink }}>Tu reçois {eur(p)}</Text>
            <Text style={{ fontSize: 13, color: C.ink }}>L'acheteur paiera {eur(p ? p + fee(p) : 0)}, protection comprise. Aucune commission pour toi.</Text>
          </View>
          {error ? <Text accessibilityRole="alert" style={{ color: C.bad, fontWeight: '600' }}>{error}</Text> : null}
          <Btn title={busy ? 'Publication…' : "Publier l'annonce"} onPress={publish} disabled={busy} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
