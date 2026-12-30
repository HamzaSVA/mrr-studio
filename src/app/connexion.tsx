import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';

import { Btn, H, P, Press, st } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { C } from '@/lib/theme';

export default function Connexion() {
  const { signIn, signUp, demo } = useAuth();
  const [create, setCreate] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (demo) return setError("La base n'est pas encore branchée : la connexion marchera dès que le fichier .env sera rempli.");
    if (create && !name.trim()) return setError('Indique ton prénom ou le nom de ta boutique.');
    setBusy(true); setError('');
    const err = create ? await signUp(email.trim(), password, name.trim()) : await signIn(email.trim(), password);
    setBusy(false);
    if (err) setError(err); else router.back();
  };

  return (
    <KeyboardAvoidingView style={st.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={st.pad} keyboardShouldPersistTaps="handled">
        <View><H>{create ? 'Crée ton compte' : 'Content de te revoir'}</H><P muted>Tu dois avoir 18 ans ou plus pour vendre et acheter sur Dalon.</P></View>
        {create ? <View><Text style={st.label}>Prénom ou nom de boutique</Text><TextInput value={name} onChangeText={setName} style={st.field} autoComplete="name" /></View> : null}
        <View><Text style={st.label}>E-mail</Text><TextInput value={email} onChangeText={setEmail} style={st.field} autoCapitalize="none" keyboardType="email-address" autoComplete="email" /></View>
        <View><Text style={st.label}>Mot de passe</Text><TextInput value={password} onChangeText={setPassword} style={st.field} secureTextEntry autoComplete={create ? 'new-password' : 'current-password'} /></View>
        {error ? <Text accessibilityRole="alert" style={{ color: C.bad, fontWeight: '600' }}>{error}</Text> : null}
        <Btn title={busy ? 'Un instant…' : create ? 'Créer mon compte' : 'Se connecter'} onPress={submit} disabled={busy} />
        <Press onPress={() => { setCreate(!create); setError(''); }} style={{ alignSelf: 'center', minHeight: 44, justifyContent: 'center' }}>
          <Text style={{ color: C.grenat, fontWeight: '700' }}>{create ? "J'ai déjà un compte" : 'Créer un compte'}</Text>
        </Press>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
