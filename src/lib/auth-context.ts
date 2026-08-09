import { createContext, useContext } from "react";
import type { Session, User } from "@supabase/supabase-js";

export type AuthResult = { error?: string };
export type SignUpResult = AuthResult & {
  needsConfirmation?: boolean;
  /** The address already has an account, so no new email was sent. */
  alreadyRegistered?: boolean;
};

export type AuthValue = {
  user: User | null;
  session: Session | null;
  loading: boolean;
  available: boolean;
  signUp: (email: string, password: string, fullName: string, redirectTo?: string) => Promise<SignUpResult>;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signOut: () => Promise<AuthResult>;
  updateProfile: (fullName: string) => Promise<AuthResult>;
};

export const AuthContext = createContext<AuthValue | null>(null);

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
