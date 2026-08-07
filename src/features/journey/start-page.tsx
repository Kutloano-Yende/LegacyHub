import { useEffect, useMemo, useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Check, Info, Lock } from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { supabase, friendlyError } from "@/lib/supabase";
import { validateSaId, validateDateOfDeath, PROVINCES, RELATIONSHIPS } from "@/lib/sa-id";
import { cn } from "@/lib/utils";

type Field = "name" | "idNumber" | "province" | "dateOfDeath" | "relationship";
type Errors = Partial<Record<Field, string>>;
const DRAFT_KEY = "legacyhub-journey-draft";

export function StartPage() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const editId = params.get("edit");

  const [name, setName] = useState("");
  const [idNumber, setIdNumber] = useState("");
  const [province, setProvince] = useState("");
  const [dateOfDeath, setDateOfDeath] = useState("");
  const [relationship, setRelationship] = useState("");

  const [errors, setErrors] = useState<Errors>({});
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loadingCase, setLoadingCase] = useState(Boolean(editId));

  // Validate the ID as they type so the derived birth date can be shown back —
  // seeing "Born 1 January 1980" is the fastest way to catch a transposed digit.
  const idResult = useMemo(() => (idNumber ? validateSaId(idNumber) : null), [idNumber]);
  const dob = idResult?.valid ? idResult.details.dateOfBirth : undefined;

  useEffect(() => {
    if (editId) return;
    const raw = sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return;
    try {
      const draft = JSON.parse(raw) as Partial<Record<Field, string>>;
      setName(draft.name ?? "");
      setIdNumber(draft.idNumber ?? "");
      setProvince(draft.province ?? "");
      setDateOfDeath(draft.dateOfDeath ?? "");
      setRelationship(draft.relationship ?? "");
    } catch {
      sessionStorage.removeItem(DRAFT_KEY);
    }
  }, [editId]);

  useEffect(() => {
    if (!editId || authLoading) return;
    if (!user || !supabase) {
      navigate(`/signin?next=${encodeURIComponent(`/start?edit=${editId}`)}`, { replace: true });
      return;
    }
    let active = true;
    void supabase.from("journeys").select("deceased_name,deceased_id_number,province,date_of_death,relationship").eq("id", editId).single().then(({ data, error }) => {
      if (!active) return;
      setLoadingCase(false);
      if (error) { setFormError(friendlyError(error.message)); return; }
      setName(String(data.deceased_name ?? ""));
      setIdNumber(String(data.deceased_id_number ?? ""));
      setProvince(String(data.province ?? ""));
      setDateOfDeath(String(data.date_of_death ?? ""));
      setRelationship(String(data.relationship ?? ""));
    });
    return () => { active = false; };
  }, [authLoading, editId, navigate, user]);

  function validate(): Errors {
    const e: Errors = {};
    if (name.trim().length < 2) e.name = "Enter their full name.";
    else if (name.trim().length > 120) e.name = "Keep the name under 120 characters.";
    const id = validateSaId(idNumber);
    if (!id.valid) e.idNumber = id.error;
    if (!province) e.province = "Choose a province.";
    const dodError = validateDateOfDeath(dateOfDeath, dob);
    if (dodError) e.dateOfDeath = dodError;
    if (!relationship) e.relationship = "Tell us your relationship to them.";
    return e;
  }

  async function onSubmit(ev: FormEvent) {
    ev.preventDefault();
    setFormError("");
    const e = validate();
    setErrors(e);
    setTouched({ name: true, idNumber: true, province: true, dateOfDeath: true, relationship: true });
    if (Object.keys(e).length) {
      document.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();
      return;
    }

    if (!user || !supabase) {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ name, idNumber, province, dateOfDeath, relationship }));
      navigate("/signup?next=/start");
      return;
    }

    setBusy(true);
    const payload = {
        owner_id: user.id,
        deceased_name: name.trim(),
        deceased_id_number: idNumber.replace(/\s|-/g, ""),
        date_of_birth: dob ? dob.toISOString().slice(0, 10) : null,
        province,
        date_of_death: dateOfDeath,
        relationship,
      };
    const query = editId
      ? supabase.from("journeys").update(payload).eq("id", editId)
      : supabase.from("journeys").insert(payload);
    const { data, error } = await query.select("id").single();
    setBusy(false);

    if (error) { setFormError(friendlyError(error.message)); return; }
    sessionStorage.removeItem(DRAFT_KEY);
    navigate(`/dashboard?id=${data.id}`);
  }

  function fieldError(f: Field) {
    return touched[f] ? errors[f] : undefined;
  }

  return (
    <div className="page-shell py-12 sm:py-16">
      <motion.div
        initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto w-full max-w-[30rem]"
      >
        <p className="eyebrow">{editId ? "Edit recovery case" : "Start a journey"}</p>
        <h1 className="mt-3 text-balance font-display text-4xl font-semibold leading-[1.1]">
          {editId ? "Keep the case details accurate." : "Let's start with who you've lost."}
        </h1>
        <p className="mt-4 text-[15px] leading-7 text-black/55">
          {editId ? "Update the information used across the dashboard, document vault and Family Guide." : "Five short questions. We'll build a timeline for the estate, the province and the institutions involved — nothing else is asked of you today."}
        </p>

        <form onSubmit={onSubmit} noValidate className="mt-9 space-y-5">
          <Field label="Their full name" htmlFor="name" error={fieldError("name")}>
            <input
              id="name" value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={() => { setTouched((t) => ({ ...t, name: true })); setErrors(validate()); }}
              placeholder="As it appears on their ID"
              aria-invalid={!!fieldError("name")}
              aria-describedby={fieldError("name") ? "name-error" : undefined}
              className={inputCls(!!fieldError("name"))}
            />
          </Field>

          <Field
            label="Their ID number"
            htmlFor="idNumber"
            error={fieldError("idNumber")}
            hint="13 digits. We check it against the official checksum."
          >
            <input
              id="idNumber" inputMode="numeric" value={idNumber}
              onChange={(e) => setIdNumber(e.target.value.replace(/[^\d\s-]/g, ""))}
              onBlur={() => { setTouched((t) => ({ ...t, idNumber: true })); setErrors(validate()); }}
              placeholder="0000000000000" maxLength={16}
              aria-invalid={!!fieldError("idNumber")}
              aria-describedby={fieldError("idNumber") ? "idNumber-error" : "idNumber-hint"}
              className={cn(inputCls(!!fieldError("idNumber")), "record")}
            />
          </Field>

          {/* Reading the ID back is the check that actually catches typos. */}
          {idResult?.valid && (
            <motion.p
              initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
              className="-mt-2 flex items-start gap-2 rounded-xl bg-fynbos-50 px-3.5 py-2.5 text-[12px] leading-5 text-fynbos-600"
            >
              <Check size={14} className="mt-0.5 shrink-0" />
              <span>
                Born{" "}
                {idResult.details.dateOfBirth.toLocaleDateString("en-ZA", {
                  day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
                })}
                {" · "}{idResult.details.citizenship === "citizen" ? "SA citizen" : "Permanent resident"}.
                Does that look right?
              </span>
            </motion.p>
          )}

          <Field label="Province" htmlFor="province" error={fieldError("province")} hint="Where they lived — this decides which Master's office handles the estate.">
            <select
              id="province" value={province}
              onChange={(e) => { setProvince(e.target.value); setTouched((t) => ({ ...t, province: true })); }}
              aria-invalid={!!fieldError("province")}
              aria-describedby={fieldError("province") ? "province-error" : "province-hint"}
              className={cn(inputCls(!!fieldError("province")), !province && "text-black/60")}
            >
              <option value="">Choose a province</option>
              {PROVINCES.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </Field>

          <Field label="Date of death" htmlFor="dateOfDeath" error={fieldError("dateOfDeath")}>
            <input
              id="dateOfDeath" type="date" value={dateOfDeath}
              max={new Date().toISOString().slice(0, 10)}
              onChange={(e) => { setDateOfDeath(e.target.value); setTouched((t) => ({ ...t, dateOfDeath: true })); }}
              onBlur={() => setErrors(validate())}
              aria-invalid={!!fieldError("dateOfDeath")}
              aria-describedby={fieldError("dateOfDeath") ? "dateOfDeath-error" : undefined}
              className={cn(inputCls(!!fieldError("dateOfDeath")), "record")}
            />
          </Field>

          <Field label="Your relationship to them" htmlFor="relationship" error={fieldError("relationship")}>
            <select
              id="relationship" value={relationship}
              onChange={(e) => { setRelationship(e.target.value); setTouched((t) => ({ ...t, relationship: true })); }}
              aria-invalid={!!fieldError("relationship")}
              aria-describedby={fieldError("relationship") ? "relationship-error" : undefined}
              className={cn(inputCls(!!fieldError("relationship")), !relationship && "text-black/60")}
            >
              <option value="">Choose one</option>
              {RELATIONSHIPS.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </Field>

          {formError && (
            <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-[13px] leading-5 text-[#b5544a]">{formError}</p>
          )}

          <Button type="submit" size="lg" className="w-full" disabled={busy || authLoading || loadingCase}>
            {busy ? "Saving the journey…" : loadingCase ? "Loading case…" : editId ? "Save case details" : "Create the journey"}
            {!busy && <ArrowRight size={16} />}
          </Button>

          {!user && !authLoading && (
            <p className="flex items-start gap-2 text-[12px] leading-5 text-black/60">
              <Info size={13} className="mt-0.5 shrink-0" />
              You'll be asked to create an account so this journey is saved and can be shared with family.
            </p>
          )}

          <p className="record flex items-center justify-center gap-1.5 pt-1 text-[10px] text-black/60">
            <Lock size={11} /> Visible only to you and the family you invite
          </p>
        </form>

        <p className="mt-8 text-center text-[13px] text-black/60">
          Not ready? <Link to="/dashboard" className="font-semibold text-harbor-600 hover:underline">Look around the demo first</Link>
        </p>
      </motion.div>
    </div>
  );
}

function Field({
  label, hint, error, htmlFor, children,
}: {
  label: string; hint?: string; error?: string; htmlFor: string; children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="block text-[12.5px] font-bold text-ink">{label}</label>
      <div className="mt-1.5">{children}</div>
      {error ? (
        <p id={`${htmlFor}-error`} role="alert" className="mt-1.5 text-[11.5px] font-medium text-[#b5544a]">{error}</p>
      ) : hint ? (
        <p id={`${htmlFor}-hint`} className="mt-1.5 text-[11.5px] leading-4 text-black/60">{hint}</p>
      ) : null}
    </div>
  );
}

function inputCls(invalid: boolean) {
  return cn(
    "h-12 w-full rounded-2xl border bg-white px-4 text-sm outline-none transition",
    invalid
      ? "border-[#b5544a] focus:border-[#b5544a] focus:ring-4 focus:ring-red-50"
      : "border-black/10 focus:border-harbor-400 focus:ring-4 focus:ring-harbor-50",
  );
}
