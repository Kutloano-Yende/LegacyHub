import { useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Check, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Brand } from "@/components/shared/brand";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";

type Errors = Partial<Record<"fullName" | "email" | "password", string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function safeNext(value: string | null): string {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/dashboard";
}

export function AuthPage({ mode }: { mode: "signin" | "signup" }) {
  const { signIn, signUp, user, loading, available } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get("next"));

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState("");
  const [confirmSent, setConfirmSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const isSignup = mode === "signup";

  if (!loading && user) return <Navigate to={next} replace />;

  function validate(): boolean {
    const e: Errors = {};
    if (isSignup && fullName.trim().length < 2) e.fullName = "Please enter your name.";
    if (!email.trim()) e.email = "Enter your email address.";
    else if (!EMAIL.test(email.trim())) e.email = "That doesn't look like an email address.";
    if (!password) e.password = "Enter your password.";
    else if (isSignup && password.length < 8) e.password = "Use at least 8 characters.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function onSubmit(ev: FormEvent) {
    ev.preventDefault();
    setFormError("");
    if (!validate()) return;

    setBusy(true);
    const result = isSignup
      ? await signUp(email.trim().toLowerCase(), password, fullName.trim(), `${window.location.origin}${next}`)
      : await signIn(email.trim().toLowerCase(), password);
    setBusy(false);

    if (result.error) { setFormError(result.error); return; }
    if (isSignup && "needsConfirmation" in result && result.needsConfirmation) {
      setConfirmSent(true);
      return;
    }
    navigate(next, { replace: true });
  }

  if (loading) {
    return <Shell><p role="status" className="text-center text-sm text-black/50">Checking your account…</p></Shell>;
  }

  if (confirmSent) {
    return (
      <Shell>
        <div className="text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-fynbos-50 text-fynbos-600"><Check size={22} /></span>
          <h1 className="mt-5 font-display text-2xl font-semibold">Check your email</h1>
          <p className="mt-3 text-sm leading-6 text-black/55">
            We've sent a confirmation link to <strong className="text-ink">{email}</strong>. Click it to finish setting
            up your account.
          </p>
          <Button variant="outline" className="mt-6 w-full" asChild><Link to="/dashboard">Browse the demo instead</Link></Button>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <h1 className="font-display text-3xl font-semibold">
        {isSignup ? "Create your account" : "Welcome back"}
      </h1>
      <p className="mt-2.5 text-sm leading-6 text-black/55">
        {isSignup
          ? "One account holds every journey your family is working through."
          : "Sign in to pick up where your family left off."}
      </p>

      {!available && (
        <p role="alert" className="mt-5 rounded-xl bg-ember-50 px-4 py-3 text-[13px] leading-5 text-black/65">
          Accounts aren't configured in this build. You can still explore the full demo.
        </p>
      )}

      <form onSubmit={onSubmit} noValidate className="mt-7 space-y-4">
        {isSignup && (
          <Field label="Your name" error={errors.fullName} htmlFor="fullName">
            <input
              id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)}
              autoComplete="name" placeholder="Naledi Mokoena"
              aria-invalid={!!errors.fullName}
              aria-describedby={errors.fullName ? "fullName-error" : undefined}
              className={inputCls(!!errors.fullName)}
            />
          </Field>
        )}

        <Field label="Email" error={errors.email} htmlFor="email">
          <input
            id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)}
            autoComplete="email" placeholder="you@example.co.za"
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? "email-error" : undefined}
            className={inputCls(!!errors.email)}
          />
        </Field>

        <Field
          label="Password"
          error={errors.password}
          htmlFor="password"
          hint={isSignup ? "At least 8 characters." : undefined}
        >
          <div className="relative">
            <input
              id="password" type={show ? "text" : "password"} value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={isSignup ? "new-password" : "current-password"}
              placeholder={isSignup ? "Choose a password" : "Your password"}
              aria-invalid={!!errors.password}
              aria-describedby={errors.password ? "password-error" : undefined}
              className={cn(inputCls(!!errors.password), "pr-12")}
            />
            <button
              type="button" onClick={() => setShow(!show)}
              aria-label={show ? "Hide password" : "Show password"}
              className="absolute right-3 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-black/40 hover:text-ink"
            >
              {show ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </Field>

        {formError && (
          <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-[13px] leading-5 text-[#b5544a]">
            {formError}
          </p>
        )}

        <Button type="submit" size="lg" className="w-full" disabled={busy || !available}>
          {busy ? "One moment…" : isSignup ? "Create account" : "Sign in"}
          {!busy && <ArrowRight size={16} />}
        </Button>
      </form>

      <p className="mt-5 text-center text-[13px] text-black/50">
        {isSignup ? "Already have an account? " : "New to LegacyHub? "}
        <Link to={isSignup ? "/signin" : "/signup"} className="font-semibold text-harbor-600 hover:underline">
          {isSignup ? "Sign in" : "Create one"}
        </Link>
      </p>

      {/* Nobody grieving should hit a wall before they can see what this is. */}
      <div className="mt-7 border-t border-black/[.07] pt-6">
        <Button variant="outline" className="w-full" asChild>
          <Link to="/dashboard">Explore the demo — no account needed</Link>
        </Button>
        <p className="record mt-3 flex items-center justify-center gap-1.5 text-[10px] text-black/35">
          <ShieldCheck size={11} /> POPIA-conscious · Your data is visible only to your family
        </p>
      </div>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="page-shell flex min-h-[calc(100vh-4.5rem)] items-center justify-center py-12">
      <motion.div
        initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-[26rem] rounded-[2rem] border border-black/[.07] bg-white p-8 shadow-card sm:p-9"
      >
        <div className="mb-7 flex justify-center"><Brand /></div>
        {children}
      </motion.div>
    </div>
  );
}

function Field({
  label, error, hint, htmlFor, children,
}: {
  label: string; error?: string; hint?: string; htmlFor: string; children: React.ReactNode;
}) {
  return (
    <div>
      {/* Persistent visible label — never a placeholder standing in for one. */}
      <label htmlFor={htmlFor} className="block text-[12.5px] font-bold text-ink">{label}</label>
      <div className="mt-1.5">{children}</div>
      {error ? (
        <p id={`${htmlFor}-error`} role="alert" className="mt-1.5 text-[11.5px] font-medium text-[#b5544a]">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-[11.5px] text-black/40">{hint}</p>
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
