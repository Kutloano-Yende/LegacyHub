import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, Eye, EyeOff, Globe2, Landmark, LoaderCircle, LockKeyhole, Mail, ShieldCheck, Sparkles } from "lucide-react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { AuthShowcase } from "@/components/auth/auth-showcase";
import { Brand } from "@/components/shared/brand";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";

type Errors = Partial<Record<"fullName" | "email" | "password", string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const demoSteps = [
  "Preparing John Mokoena’s Recovery Journey…",
  "Checking Recovery Progress…",
  "Preparing AI Family Guide…",
  "Loading Documents…",
];
const DEMO_STEP_INTERVAL_MS = 350;
const DEMO_HANDOFF_DELAY_MS = 120;

function safeNext(value: string | null, fallback: string): string {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : fallback;
}

export function AuthPage({ mode }: { mode: "signin" | "signup" }) {
  const { signIn, signUp, user, loading, available } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const isSignup = mode === "signup";
  const next = safeNext(params.get("next"), isSignup ? "/start" : "/dashboard");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState("");
  const [confirmSent, setConfirmSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [demoStep, setDemoStep] = useState<number | null>(null);
  const demoTimers = useRef<number[]>([]);

  useEffect(() => () => demoTimers.current.forEach(window.clearTimeout), []);

  if (!loading && user) return <Navigate to={next} replace />;

  function validate(): boolean {
    const nextErrors: Errors = {};
    if (isSignup && fullName.trim().length < 2) nextErrors.fullName = "Please enter your name.";
    if (!email.trim()) nextErrors.email = "Enter your email address.";
    else if (!EMAIL.test(email.trim())) nextErrors.email = "That doesn't look like an email address.";
    if (!password) nextErrors.password = "Enter your password.";
    else if (isSignup && password.length < 8) nextErrors.password = "Use at least 8 characters.";
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError("");
    if (!validate()) return;

    setBusy(true);
    const result = isSignup
      ? await signUp(email.trim().toLowerCase(), password, fullName.trim(), `${window.location.origin}${next}`)
      : await signIn(email.trim().toLowerCase(), password);
    setBusy(false);

    if (result.error) { setFormError(result.error); return; }

    // No email was sent, so saying "check your email" would leave them waiting
    // for something that is never coming.
    if (isSignup && "alreadyRegistered" in result && result.alreadyRegistered) {
      setFormError("That email already has a LegacyHub account. Sign in instead, or use \u2018Forgot password?\u2019 if you can\u2019t get in.");
      return;
    }

    if (isSignup && "needsConfirmation" in result && result.needsConfirmation) {
      setConfirmSent(true);
      return;
    }
    navigate(next, { replace: true });
  }

  function showProviderMessage(provider: "Google" | "Microsoft") {
    setFormError(`${provider} sign-in is not enabled for this prototype yet. Use email and password, or explore the demo.`);
  }

  function beginDemo() {
    if (demoStep !== null) return;
    setFormError("");
    ["legacyhub-demo-stage-statuses", "legacyhub-demo-documents", "legacyhub-demo-family", "legacyhub-guide-demo", "legacyhub-reminders-demo"].forEach((key) => window.localStorage.removeItem(key));
    setDemoStep(0);
    demoSteps.slice(1).forEach((_, index) => {
      demoTimers.current.push(window.setTimeout(() => setDemoStep(index + 1), (index + 1) * DEMO_STEP_INTERVAL_MS));
    });
    demoTimers.current.push(window.setTimeout(() => navigate("/dashboard"), demoSteps.length * DEMO_STEP_INTERVAL_MS + DEMO_HANDOFF_DELAY_MS));
  }

  if (loading) return <AuthShell><p role="status" className="text-center text-sm text-black/60">Preparing your secure workspace…</p></AuthShell>;

  if (confirmSent) {
    return <AuthShell>
      <div className="text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-fynbos-50 text-fynbos-600 shadow-soft"><Check size={24} /></span>
        <p className="eyebrow mt-6">One last step</p>
        <h1 className="mt-3 font-display text-3xl font-semibold">Check your email</h1>
        <p className="mx-auto mt-4 max-w-sm text-sm leading-6 text-black/55">We’ve sent a secure confirmation link to <strong className="text-ink">{email}</strong>. Open it to finish setting up your workspace.</p>
        <Button variant="outline" className="mt-8 w-full rounded-2xl" asChild><Link to="/dashboard">Experience the demo instead <ArrowRight size={16}/></Link></Button>
      </div>
    </AuthShell>;
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#fcfbf8] lg:flex">
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(circle_at_86%_11%,rgba(222,189,138,.16),transparent_20%),radial-gradient(circle_at_76%_88%,rgba(98,145,136,.1),transparent_27%)] lg:hidden" />
      <AuthShowcase />

      <main className="relative flex min-h-screen flex-1 items-center justify-center px-4 py-8 sm:px-7 lg:w-[45%] lg:px-9 xl:px-14">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(255,255,255,.95),transparent_35%)]" />
        <motion.section initial={{ opacity: 0, y: 18, scale: .985 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: .62, ease: [0.22, 1, 0.36, 1] }} className="relative w-full max-w-[28.5rem] rounded-[2rem] border border-white/80 bg-white/75 p-6 shadow-[0_25px_90px_rgba(18,42,56,.12)] backdrop-blur-xl sm:p-9">
          <div className="flex items-center justify-between lg:hidden"><Brand/><span className="record text-[10px] text-black/60">Secure workspace</span></div>
          <div className="mt-8 lg:mt-0">
            <div className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-2xl bg-harbor-900 text-amber-100 shadow-lift"><Sparkles size={18}/></span><span className="record text-[10px] uppercase tracking-[.17em] text-black/60">Your family workspace</span></div>
            <h1 className="mt-6 font-display text-[2.15rem] font-semibold leading-[1.05] tracking-[-.035em] sm:text-[2.5rem]">{isSignup ? "Create your account" : "Welcome back"}</h1>
            <p className="mt-3 text-[14px] leading-6 text-black/60">{isSignup ? "A secure home for every recovery journey your family is working through." : "Continue your family’s recovery journey."}</p>
          </div>

          {!available && <p role="alert" className="mt-6 rounded-2xl border border-ember-400/20 bg-ember-50/70 px-4 py-3 text-[12.5px] leading-5 text-black/65">Accounts are not configured in this build. The full John Mokoena demo remains available below.</p>}

          <form onSubmit={onSubmit} noValidate className="mt-7 space-y-4">
            {isSignup && <Field label="Your name" error={errors.fullName} htmlFor="fullName"><input id="fullName" value={fullName} onChange={(event) => setFullName(event.target.value)} autoComplete="name" placeholder="Naledi Mokoena" aria-invalid={!!errors.fullName} aria-describedby={errors.fullName ? "fullName-error" : undefined} className={inputClass(!!errors.fullName)} /></Field>}
            <Field label="Email address" error={errors.email} htmlFor="email"><div className="relative"><Mail aria-hidden size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-black/60"/><input id="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" placeholder="you@example.co.za" aria-invalid={!!errors.email} aria-describedby={errors.email ? "email-error" : undefined} className={cn(inputClass(!!errors.email), "pl-11")} /></div></Field>
            <Field label="Password" error={errors.password} htmlFor="password" hint={isSignup ? "At least 8 characters." : undefined}><div className="relative"><LockKeyhole aria-hidden size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-black/60"/><input id="password" type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={isSignup ? "new-password" : "current-password"} placeholder={isSignup ? "Choose a password" : "Enter your password"} aria-invalid={!!errors.password} aria-describedby={errors.password ? "password-error" : undefined} className={cn(inputClass(!!errors.password), "pl-11 pr-12")} /><button type="button" onClick={() => setShowPassword((current) => !current)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-xl text-black/60 transition hover:bg-harbor-50 hover:text-harbor-600">{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div></Field>

            {!isSignup && <div className="flex items-center justify-between gap-3 pt-1"><button type="button" role="checkbox" aria-checked={remember} onClick={() => setRemember((current) => !current)} className="group flex items-center gap-2 text-[12.5px] font-medium text-black/55"><span className={cn("grid size-4 place-items-center rounded-[5px] border transition", remember ? "border-harbor-900 bg-harbor-900 text-white" : "border-black/20 bg-white group-hover:border-harbor-400")}>{remember && <Check size={11} strokeWidth={3}/>}</span>Remember me</button><button type="button" onClick={() => setFormError("Password reset is not enabled in this prototype yet. Please use the demo while authentication is being configured.")} className="text-[12.5px] font-semibold text-harbor-600 transition hover:text-harbor-900 hover:underline">Forgot password?</button></div>}

            <AnimatePresence initial={false}>{formError && <motion.p initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} role="alert" className="rounded-2xl border border-red-100 bg-red-50/80 px-4 py-3 text-[12.5px] leading-5 text-[#a64d45]">{formError}</motion.p>}</AnimatePresence>

            <Button type="submit" size="lg" className="h-[3.25rem] w-full rounded-2xl bg-harbor-900 shadow-[0_12px_28px_rgba(18,42,56,.18)] transition duration-300 hover:-translate-y-0.5 hover:bg-harbor-600 hover:shadow-[0_16px_35px_rgba(18,42,56,.24)]" disabled={busy || !available}>{busy ? <><LoaderCircle className="animate-spin" size={17}/>One moment…</> : <>{isSignup ? "Create secure account" : "Sign in"}<ArrowRight size={17}/></>}</Button>
          </form>

          <div className="my-6 flex items-center gap-3"><span className="h-px flex-1 bg-black/[.09]"/><span className="record text-[10px] uppercase tracking-[.15em] text-black/60">or continue with</span><span className="h-px flex-1 bg-black/[.09]"/></div>
          <div className="grid gap-2 sm:grid-cols-2"><ProviderButton icon={<Globe2 size={17}/>} label="Google" onClick={() => showProviderMessage("Google")}/><ProviderButton icon={<Landmark size={17}/>} label="Microsoft" onClick={() => showProviderMessage("Microsoft")}/></div>

          <button type="button" onClick={beginDemo} disabled={demoStep !== null} className="group mt-6 w-full rounded-2xl border border-harbor-600/10 bg-gradient-to-r from-harbor-50 via-white to-ember-50/70 p-4 text-left transition duration-300 hover:-translate-y-0.5 hover:border-harbor-400/30 hover:shadow-lift disabled:cursor-wait">
            <span className="flex items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-harbor-900 text-amber-100 shadow-sm">{demoStep === null ? <Sparkles size={17}/> : <LoaderCircle size={17} className="animate-spin"/>}</span><span className="min-w-0 flex-1"><span className="block text-[13px] font-bold text-ink">{demoStep === null ? "Experience the demo" : "Loading…"}</span><span role={demoStep === null ? undefined : "status"} className="mt-0.5 block truncate text-[11.5px] text-black/60">{demoStep === null ? "See LegacyHub in action with a sample journey" : demoSteps[demoStep]}</span></span><ArrowRight size={18} className="shrink-0 text-harbor-600 transition-transform duration-300 group-hover:translate-x-1"/></span>
          </button>

          <p className="mt-6 text-center text-[12.5px] text-black/60">{isSignup ? "Already have an account?" : "New to LegacyHub?"} <Link to={isSignup ? "/signin" : "/signup"} className="font-bold text-harbor-600 transition hover:text-harbor-900 hover:underline">{isSignup ? "Sign in" : "Create an account"}</Link></p>
          <p className="record mt-5 flex items-center justify-center gap-1.5 text-center text-[9.5px] leading-4 text-black/60"><ShieldCheck size={12}/> POPIA-conscious · Your family’s information stays protected</p>
        </motion.section>
      </main>
    </div>
  );
}

function AuthShell({ children }: { children: ReactNode }) {
  return <div className="flex min-h-screen items-center justify-center bg-cream px-4"><div className="w-full max-w-md rounded-[2rem] border border-white bg-white/80 p-8 shadow-soft backdrop-blur">{children}</div></div>;
}

function ProviderButton({ icon, label, onClick }: { icon: ReactNode; label: string; onClick: () => void }) {
  return <button type="button" onClick={onClick} className="flex h-11 items-center justify-center gap-2 rounded-xl border border-black/[.09] bg-white text-[12px] font-semibold text-black/65 transition duration-300 hover:-translate-y-px hover:border-harbor-400/30 hover:bg-harbor-50 hover:text-harbor-700 hover:shadow-sm"><span className="text-harbor-600">{icon}</span>{label}</button>;
}

function Field({ label, error, hint, htmlFor, children }: { label: string; error?: string; hint?: string; htmlFor: string; children: ReactNode }) {
  return <div><label htmlFor={htmlFor} className="mb-2 block text-[12px] font-bold text-ink">{label}</label>{children}{error ? <p id={`${htmlFor}-error`} role="alert" className="mt-1.5 text-[11.5px] font-medium text-[#b5544a]">{error}</p> : hint ? <p className="mt-1.5 text-[10.5px] text-black/60">{hint}</p> : null}</div>;
}

function inputClass(invalid: boolean) {
  return cn("h-12 w-full rounded-2xl border bg-white/85 px-4 text-sm text-ink shadow-[inset_0_1px_2px_rgba(18,42,56,.025)] outline-none transition duration-300 placeholder:text-black/60 focus:-translate-y-px focus:border-harbor-400 focus:bg-white focus:ring-4 focus:ring-harbor-50", invalid ? "border-[#c16a61] focus:border-[#b5544a] focus:ring-red-50" : "border-black/[.1]");
}
