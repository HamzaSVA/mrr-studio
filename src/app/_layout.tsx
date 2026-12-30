import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { AuthProvider } from '@/lib/auth';
import { C } from '@/lib/theme';

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShadowVisible: false, headerTintColor: C.ink, headerTitleStyle: { fontWeight: '800' }, headerBackButtonDisplayMode: 'minimal', contentStyle: { backgroundColor: C.bg } }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="item/[id]" options={{ title: '' }} />
        <Stack.Screen name="checkout/[id]" options={{ title: 'Ta commande', presentation: 'modal' }} />
        <Stack.Screen name="chat/[id]" options={{ title: 'Conversation' }} />
        <Stack.Screen name="commandes" options={{ title: 'Commandes' }} />
        <Stack.Screen name="connexion" options={{ title: 'Connexion', presentation: 'modal' }} />
      </Stack>
    </AuthProvider>
  );
}
