import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

/**
 * The app is designed to run without a backend: signed-out visitors browse a
 * demo journey. So a missing config is a degraded mode, not a crash — the
 * landing page and demo still work, only sign-in is unavailable.
 */
export const isSupabaseConfigured = Boolean(url && key);

if (!isSupabaseConfigured && import.meta.env.DEV) {
  console.warn(
    "Supabase env vars are missing — running in demo-only mode. " +
      "Copy .env.example to .env.local to enable accounts.",
  );
}

export const supabase = isSupabaseConfigured
  ? createClient(url!, key!, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : null;

/* ---------- Row types ---------- */

export type StageStatus = "complete" | "current" | "upcoming";

export type JourneyRow = {
  id: string;
  owner_id: string;
  deceased_name: string;
  deceased_id_number: string;
  date_of_birth: string | null;
  province: string;
  date_of_death: string;
  relationship: string;
  status: "active" | "archived" | "completed";
  created_at: string;
};

export type StageRow = {
  id: string;
  journey_id: string;
  position: number;
  title: string;
  owner: string;
  description: string | null;
  duration: string | null;
  next_step: string | null;
  documents: string[];
  status: StageStatus;
  completed_at: string | null;
};

export type TaskRow = {
  id: string;
  journey_id: string;
  stage_id: string | null;
  label: string;
  done: boolean;
  due_date: string | null;
  created_at: string;
};

export type ProfileRow = {
  id: string;
  full_name: string | null;
  created_at: string;
};

export type FamilyMemberRow = {
  id: string;
  journey_id: string;
  user_id: string | null;
  email: string;
  full_name: string | null;
  role: string;
  created_at: string;
};

export type DocumentRow = {
  id: string;
  journey_id: string;
  stage_id: string | null;
  name: string;
  category: "Identity" | "Estate" | "Benefits" | "Insurance" | "Property";
  status: "uploaded" | "missing" | "required" | "verified" | "not_applicable";
  storage_path: string;
  mime_type: string | null;
  size_bytes: number | null;
  uploaded_by: string | null;
  verified_by: string | null;
  verified_at: string | null;
  created_at: string;
};

/** The death-registration process — distinct from the estate. */
export type DeathEventRow = {
  id: string;
  journey_id: string;
  place_of_death: string | null;
  province: string | null;
  date_of_death: string | null;
  reported_by: string | null;
  reporting_channel: "home_affairs" | "saps" | "sa_mission_abroad" | "funeral_undertaker" | "other" | null;
  funeral_undertaker: string | null;
  notification_status: "not_started" | "in_progress" | "registered";
  certificate_status: "not_issued" | "abridged_issued" | "unabridged_issued";
  certificate_document_id: string | null;
  has_will: boolean | null;
  has_known_assets: boolean | null;
  created_at: string;
  updated_at: string;
};

export type EstateStatus =
  | "identified" | "reported" | "under_review" | "docs_requested"
  | "accepted" | "representative_appointed" | "administration" | "distribution" | "finalised";

/** The deceased estate administered under the Master of the High Court. */
export type EstateRow = {
  id: string;
  journey_id: string;
  estate_reference: string | null;
  estimated_value: number | null;
  will_status: "unknown" | "testate" | "intestate";
  marital_status: "unknown" | "single" | "married" | "divorced" | "widowed";
  marital_regime: "unknown" | "in_community" | "out_of_community_with_accrual" | "out_of_community_without_accrual" | "not_applicable";
  master_office_id: string | null;
  estate_status: EstateStatus;
  reported_at: string | null;
  appointed_at: string | null;
  created_at: string;
  updated_at: string;
};

export type GuideMessageRow = {
  id: string;
  journey_id: string;
  role: "guide" | "user";
  body: string;
  created_at: string;
};

export type NotificationRow = {
  id: string;
  journey_id: string;
  title: string;
  detail: string;
  due_at: string | null;
  dismissed_at: string | null;
  created_at: string;
};

/** Postgres errors are precise but not kind. Translate the ones users can hit. */
export function friendlyError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) return "That email and password don't match. Please try again.";
  if (m.includes("user already registered")) return "There's already an account with that email. Try signing in instead.";
  if (m.includes("email not confirmed")) return "Please confirm your email address first — check your inbox.";
  if (m.includes("password should be at least")) return "Your password needs to be at least 6 characters.";
  if (m.includes("deceased_id_number")) return "That ID number isn't in the expected 13-digit format.";
  if (m.includes("death_after_birth")) return "The date of death is before the date of birth in that ID number.";
  if (m.includes("death_not_future")) return "The date of death can't be in the future.";
  if (m.includes("rate limit") || m.includes("too many")) return "Too many attempts. Please wait a moment and try again.";
  if (m.includes("failed to fetch")) return "We couldn't reach the server. Check your connection and try again.";
  if (m.includes("row-level security") || m.includes("permission denied")) return "You don't have permission to change that record.";
  if (m.includes("duplicate key")) return "That record already exists.";
  if (m.includes("payload too large") || m.includes("maximum allowed size")) return "That file is too large. Upload a file smaller than 10 MB.";
  if (m.includes("mime type") || m.includes("invalid file type")) return "Use a PDF, JPG or PNG file.";
  if (m.includes("bucket") && m.includes("not found")) return "Secure document storage is not available in this environment yet.";
  if (m.includes("not found")) return "We couldn't find that record. It may have been removed.";
  return message;
}
