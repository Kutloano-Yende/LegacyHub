import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { AuthContext, type AuthValue } from "@/lib/auth-context";
import { friendlyError, isSupabaseConfigured, supabase } from "@/lib/supabase";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    if (!supabase) {
      setLoading(false);
      return;
    }

    void supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;
      if (error && import.meta.env.DEV) console.warn("Unable to restore session:", error.message);
      setSession(data.session ?? null);
      setLoading(false);
    });

    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      setLoading(false);
    });

    return () => {
      mounted = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const value = useMemo<AuthValue>(() => ({
    user: session?.user ?? null,
    session,
    loading,
    available: isSupabaseConfigured,

    async signUp(email, password, fullName, redirectTo) {
      if (!supabase) return { error: "Accounts aren't available in this build." };
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
          emailRedirectTo: redirectTo,
        },
      });
      if (error) return { error: friendlyError(error.message) };

      // Supabase does not error when the address is already registered — that
      // would let anyone enumerate accounts. It returns a user with an empty
      // `identities` array and sends no email. Without this check we told people
      // to "check your email" for a message that was never sent.
      if (data.user && (data.user.identities?.length ?? 0) === 0) {
        return { alreadyRegistered: true };
      }

      return { needsConfirmation: !data.session };
    },

    async signIn(email, password) {
      if (!supabase) return { error: "Accounts aren't available in this build." };
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      return error ? { error: friendlyError(error.message) } : {};
    },

    async signOut() {
      if (!supabase) return {};
      const { error } = await supabase.auth.signOut();
      return error ? { error: friendlyError(error.message) } : {};
    },

    async updateProfile(fullName) {
      if (!supabase || !session?.user) return { error: "Sign in to update your profile." };
      const { error: authError } = await supabase.auth.updateUser({ data: { full_name: fullName } });
      if (authError) return { error: friendlyError(authError.message) };

      const { error: profileError } = await supabase
        .from("profiles")
        .upsert({ id: session.user.id, full_name: fullName }, { onConflict: "id" });
      return profileError ? { error: friendlyError(profileError.message) } : {};
    },
  }), [session, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
