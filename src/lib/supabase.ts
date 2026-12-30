import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const key = process.env.EXPO_PUBLIC_SUPABASE_KEY ?? '';

// Tant que le fichier .env n'est pas rempli, l'appli tourne en mode démonstration
// avec des annonces d'exemple gardées en mémoire.
export const configured = url.length > 0 && key.length > 0;

export const supabase = createClient(
  configured ? url : 'https://exemple.supabase.co',
  configured ? key : 'cle-publique-manquante',
  {
    auth: {
      storage: Platform.OS === 'web' && typeof window === 'undefined' ? undefined : AsyncStorage,
      autoRefreshToken: configured,
      persistSession: configured,
      detectSessionInUrl: false,
    },
  },
);
