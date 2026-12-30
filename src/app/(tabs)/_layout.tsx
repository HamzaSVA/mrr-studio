import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router/js-tabs';
import { View } from 'react-native';

import { C } from '@/lib/theme';

const icon = (name: keyof typeof Ionicons.glyphMap) =>
  function TabIcon({ focused }: { focused: boolean }) {
    return <Ionicons name={focused ? name : (`${name}-outline` as keyof typeof Ionicons.glyphMap)} size={24} color={focused ? C.grenat : C.muted} />;
  };

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: C.grenat, tabBarInactiveTintColor: C.muted, tabBarLabelStyle: { fontWeight: '600', fontSize: 11 }, tabBarStyle: { borderTopColor: C.line, backgroundColor: '#fff' } }}>
      <Tabs.Screen name="index" options={{ title: 'Accueil', tabBarIcon: icon('home') }} />
      <Tabs.Screen name="favoris" options={{ title: 'Favoris', tabBarIcon: icon('heart') }} />
      <Tabs.Screen
        name="vendre"
        options={{
          title: 'Vendre',
          tabBarIcon: () => (
            <View style={{ width: 48, height: 48, borderRadius: 24, marginTop: -18, backgroundColor: C.grenat, alignItems: 'center', justifyContent: 'center', shadowColor: C.grenat, shadowOpacity: 0.35, shadowRadius: 8, shadowOffset: { width: 0, height: 6 }, elevation: 6 }}>
              <Ionicons name="add" size={28} color="#fff" />
            </View>
          ),
        }}
      />
      <Tabs.Screen name="messages" options={{ title: 'Messages', tabBarIcon: icon('chatbubble') }} />
      <Tabs.Screen name="profil" options={{ title: 'Profil', tabBarIcon: icon('person') }} />
    </Tabs>
  );
}
