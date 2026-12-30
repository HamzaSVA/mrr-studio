import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import { configured, supabase } from './supabase';

type Auth = {
  ready: boolean;
  signedIn: boolean;
  demo: boolean;
  email: string;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (email: string, password: string, name: string) => Promise<string | null>;
  signOut: () => Promise<void>;
};

const Ctx = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(!configured);

  useEffect(() => {
    if (!configured) return;
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true); });
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const value: Auth = {
    ready,
    demo: !configured,
    signedIn: !configured || !!session,
    email: session?.user.email ?? '',
    signIn: async (email, password) => {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      return error ? 'E-mail ou mot de passe incorrect.' : null;
    },
    signUp: async (email, password, name) => {
      const { error } = await supabase.auth.signUp({ email, password, options: { data: { name } } });
      return error ? "L'inscription n'a pas abouti. Vérifie l'e-mail et choisis un mot de passe de 8 caractères ou plus." : null;
    },
    signOut: async () => { await supabase.auth.signOut(); },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): Auth {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth doit être utilisé dans AuthProvider');
  return v;
}
