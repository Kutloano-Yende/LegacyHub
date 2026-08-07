import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase, isSupabaseConfigured, friendlyError } from "@/lib/supabase";

type AuthValue = {
  user: User | null;
  session: Session | null;
  /** True until the first session check resolves, so routes don't flash. */
  loading: boolean;
  available: boolean;
  signUp: (email: string, password: string, fullName: string) => Promise<{ error?: string; needsConfirmation?: boolean }>;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => sub.subscription.unsubscribe();
  }, []);

  const value = useMemo<AuthValue>(() => ({
    user: session?.user ?? null,
    session,
    loading,
    available: isSupabaseConfigured,

    async signUp(email, password, fullName) {
      if (!supabase) return { error: "Accounts aren't available in this build." };
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName } },
      });
      if (error) return { error: friendlyError(error.message) };
      // With email confirmation on, a session isn't issued until the link is clicked.
      return { needsConfirmation: !data.session };
    },

    async signIn(email, password) {
      if (!supabase) return { error: "Accounts aren't available in this build." };
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      return error ? { error: friendlyError(error.message) } : {};
    },

    async signOut() {
      await supabase?.auth.signOut();
    },
  }), [session, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
