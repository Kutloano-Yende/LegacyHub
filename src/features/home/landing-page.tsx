import { motion } from "framer-motion";
import {
  ArrowRight, Check, Clock, FileText, FolderLock, Landmark,
  MessageCircleHeart, Route, ShieldCheck, Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { demoCase, journeySteps } from "@/data/mock";
import { cn } from "@/lib/utils";

const rise = {
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] as const },
};

/**
 * The hero card shows the same estate the app opens on, so clicking through
 * from the landing page lands on a journey the visitor already recognises.
 */
const heroProgress = Math.round(
  (journeySteps.filter((s) => s.status === "complete").length / journeySteps.length) * 100,
);
const heroStage = journeySteps.findIndex((s) => s.status === "current") + 1;
const preview = journeySteps.slice(0, 6).map((s) => ({
  label: s.title,
  meta: s.status === "upcoming" ? "Not started" : s.date,
  state: s.status === "complete" ? "done" : s.status === "current" ? "active" : "next",
}));

const mission = [
  { icon: Landmark, title: "Government, decoded", copy: "Home Affairs and the Master of the High Court, explained in the order you actually need them — with the exact forms, offices and documents for your province." },
  { icon: Clock, title: "Every institution, tracked", copy: "Banks, insurers, retirement funds and medical schemes each have their own clock. We hold the reference numbers and tell you when to follow up." },
  { icon: Users, title: "Shared, not shouldered alone", copy: "Invite family. Assign tasks. Everyone sees the same timeline, so the burden stops falling on whoever answered the phone first." },
];

const steps = [
  { n: "01", title: "Tell us who you lost", copy: "Five short questions. Name, ID, province, date, your relationship. Nothing else." },
  { n: "02", title: "Get your journey", copy: "We build a timeline specific to the estate, the province and the institutions involved." },
  { n: "03", title: "Follow one step at a time", copy: "Never a wall of tasks — just the next thing, what it needs, and how long it takes." },
  { n: "04", title: "We keep the paper trail", copy: "Every document, reference number and deadline stays filed against the institution that wants it." },
];

const stories = [
  { quote: "I was the executor by default — I'm the eldest. I had no idea the Master's office even existed. Having the next step in front of me meant I could stop lying awake trying to remember what I'd forgotten.", initials: "NM", name: "Naledi M.", role: "Executor · Limpopo" },
  { quote: "The retirement fund took five months and nobody ever told us that was normal. Seeing “this stage usually takes 4–6 months” on the screen was the first time I stopped panicking about it.", initials: "JP", name: "Johan P.", role: "Widower · Western Cape" },
  { quote: "I handle about forty deceased estates a year. My clients arrive with a shoebox. Now they arrive with a document list that's already 80% complete — it saves everyone weeks.", initials: "AK", name: "Aisha K.", role: "Attorney · Gauteng" },
];

export function LandingPage() {
  return (
    <>
      {/* ---------- Hero ---------- */}
      <section className="relative overflow-hidden pb-20 pt-14 sm:pb-28 sm:pt-20">
        <div className="pointer-events-none absolute left-[58%] top-4 size-[34rem] rounded-full bg-harbor-100/60 blur-3xl" />
        <div className="page-shell relative grid items-center gap-14 lg:grid-cols-[1.05fr_.95fr]">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
            <span className="inline-flex items-center gap-2 rounded-full border border-harbor-600/15 bg-white/70 px-4 py-2 text-xs font-semibold text-harbor-600 shadow-sm">
              <ShieldCheck size={14} /> Built for South African families
            </span>
            <h1 className="mt-6 text-balance text-5xl font-semibold leading-[1.03] sm:text-6xl lg:text-[4.4rem]">
              The paperwork can wait a minute.{" "}
              <span className="font-display italic text-harbor-600">You go first.</span>
            </h1>
            <p className="mt-7 max-w-xl text-lg leading-8 text-black/55">
              Home Affairs, the Master's Office, banks, insurers, funds, the deeds office. LegacyHub turns all of it
              into one calm, guided journey — so you always know what's next, what it needs, and how long it takes.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Button size="lg" asChild><Link to="/journey">Start a Journey <ArrowRight size={17} /></Link></Button>
              <Button size="lg" variant="outline" asChild><Link to="/dashboard">See a live journey</Link></Button>
            </div>
            <p className="record mt-5 text-[11px] text-black/40">Free to use · POPIA-compliant · No card required</p>
          </motion.div>

          {/* The hero image is the product itself, not an illustration. */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            className="relative mx-auto w-full max-w-lg"
          >
            <Card className="overflow-hidden rounded-[2rem] shadow-soft">
              <div className="flex items-center gap-2 border-b border-black/[.06] bg-cream/70 px-4 py-3">
                <span className="size-2.5 rounded-full bg-black/10" />
                <span className="size-2.5 rounded-full bg-black/10" />
                <span className="size-2.5 rounded-full bg-black/10" />
                <span className="record ml-2 text-[10px] text-black/35">legacyhub.co.za / journey</span>
              </div>
              <div className="p-6">
                <div className="flex items-end justify-between">
                  <div>
                    <p className="font-display text-lg font-semibold">Journey for {demoCase.name}</p>
                    <p className="record mt-0.5 text-[11px] text-black/40">Stage {heroStage} of {journeySteps.length} · {demoCase.province}</p>
                  </div>
                  <span className="record font-display text-3xl font-semibold text-harbor-600">{heroProgress}%</span>
                </div>
                <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-black/[.06]">
                  <motion.div
                    className="h-full rounded-full bg-gradient-to-r from-fynbos-500 to-harbor-400"
                    initial={{ width: 0 }} animate={{ width: `${heroProgress}%` }}
                    transition={{ duration: 0.9, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  />
                </div>
                <div className="mt-6 space-y-3.5">
                  {preview.map((s) => (
                    <div key={s.label} className="flex items-start gap-3">
                      <span className={cn(
                        "mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border",
                        s.state === "done" && "border-fynbos-500 bg-fynbos-500 text-white",
                        s.state === "active" && "border-ember-500 bg-ember-50 text-ember-500 ring-4 ring-ember-50",
                        s.state === "next" && "border-black/12 bg-white",
                      )}>
                        {s.state === "done" && <Check size={11} />}
                        {s.state === "active" && <span className="size-1.5 rounded-full bg-ember-500" />}
                      </span>
                      <div className="min-w-0">
                        <p className={cn("text-[13px] font-medium leading-5", s.state === "next" && "text-black/35")}>{s.label}</p>
                        <p className="record text-[10px] text-black/35">{s.meta}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          </motion.div>
        </div>
      </section>

      {/* ---------- Mission ---------- */}
      <section className="border-y border-black/[.06] bg-white py-20 sm:py-28">
        <div className="page-shell">
          <motion.div {...rise} className="max-w-3xl">
            <p className="eyebrow">Why we built this</p>
            <h2 className="mt-4 text-balance text-3xl font-semibold sm:text-[2.6rem] sm:leading-[1.15]">
              Nobody should have to learn estate administration while they're grieving.
            </h2>
            <p className="mt-5 max-w-2xl text-[17px] leading-8 text-black/55">
              The information exists — it's just scattered across nine institutions, twelve forms and a hundred phone
              calls. We put it in one place, in order, in plain language.
            </p>
          </motion.div>
          <div className="mt-14 grid gap-5 md:grid-cols-3">
            {mission.map((item, i) => (
              <motion.div key={item.title} {...rise} transition={{ ...rise.transition, delay: i * 0.08 }}>
                <Card className="h-full p-7 shadow-none transition duration-300 ease-settle hover:-translate-y-1 hover:shadow-card">
                  <span className="grid size-11 place-items-center rounded-2xl bg-harbor-50 text-harbor-600"><item.icon size={20} /></span>
                  <h3 className="mt-6 text-xl font-semibold">{item.title}</h3>
                  <p className="mt-3 text-sm leading-6 text-black/50">{item.copy}</p>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- How it works ---------- */}
      <section id="how" className="page-shell scroll-mt-24 py-20 sm:py-28">
        <motion.div {...rise} className="max-w-2xl">
          <p className="eyebrow">How it works</p>
          <h2 className="mt-4 text-balance text-3xl font-semibold sm:text-[2.6rem]">
            Four steps to a plan you can actually follow.
          </h2>
        </motion.div>
        {/* Numbered because this genuinely is a sequence — order carries meaning. */}
        <div className="mt-14 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, i) => (
            <motion.div key={step.n} {...rise} transition={{ ...rise.transition, delay: i * 0.07 }} className="relative">
              <div className="flex items-center gap-3">
                <span className="record text-[11px] font-medium text-ember-500">STEP {step.n}</span>
                <span className="h-px flex-1 bg-black/[.08]" />
              </div>
              <h3 className="mt-4 text-lg font-semibold">{step.title}</h3>
              <p className="mt-2 text-sm leading-6 text-black/50">{step.copy}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ---------- Journey preview ---------- */}
      <section id="journey-preview" className="scroll-mt-24 border-y border-black/[.06] bg-harbor-900 py-20 text-white sm:py-28">
        <div className="page-shell grid items-center gap-14 lg:grid-cols-2">
          <motion.div {...rise}>
            <p className="font-mono text-[10.5px] uppercase tracking-[.16em] text-ember-400">The core experience</p>
            <h2 className="mt-4 text-balance text-3xl font-semibold sm:text-[2.6rem]">The Recovery Journey</h2>
            <p className="mt-5 max-w-lg text-[17px] leading-8 text-white/60">
              Nine stages, from registering the death to final distribution. Honest waiting times, the documents each
              office wants, and a clear line between what's waiting on you and what's waiting on someone else.
            </p>
            <Button size="lg" variant="outline" className="mt-8 border-white/15 bg-white/10 text-white hover:bg-white/15" asChild>
              <Link to="/journey">Open the Journey <ArrowRight size={17} /></Link>
            </Button>
          </motion.div>
          <motion.div {...rise} transition={{ ...rise.transition, delay: 0.1 }} className="grid gap-3 sm:grid-cols-2">
            {[
              ["Death registered", "Home Affairs"], ["Death certificate", "3 days"],
              ["Funeral arrangements", "Policy claim"], ["Estate reported", "~21 working days"],
              ["Retirement benefits", "4–6 months"], ["Property transfer", "3–4 months"],
            ].map(([label, meta], i) => (
              <div key={label} className={cn("rounded-2xl p-4", i < 3 ? "bg-white/[.09]" : "bg-white/[.05]")}>
                <p className="text-sm font-semibold">{label}</p>
                <p className="record mt-1 text-[10.5px] text-white/45">{meta}</p>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ---------- Features ---------- */}
      <section id="features" className="page-shell scroll-mt-24 py-20 sm:py-28">
        <motion.div {...rise} className="max-w-2xl">
          <p className="eyebrow">What's inside</p>
          <h2 className="mt-4 text-balance text-3xl font-semibold sm:text-[2.6rem]">
            Everything the family needs, in one calm place.
          </h2>
        </motion.div>
        {/* Bento, not a 3-up repeat: the AI Guide is the differentiator and gets the room. */}
        <div className="mt-14 grid gap-4 lg:grid-cols-3">
          <motion.div {...rise} className="lg:col-span-2 lg:row-span-2">
            <Card className="h-full p-8">
              <span className="grid size-11 place-items-center rounded-2xl bg-ember-50 text-ember-500"><MessageCircleHeart size={20} /></span>
              <h3 className="mt-6 text-2xl font-semibold">The AI Family Guide</h3>
              <p className="mt-3 max-w-lg text-sm leading-6 text-black/50">
                It knows your journey — the province, the stage, the documents you've already uploaded — and answers in
                plain language. Ask "do we need a lawyer?" and get an answer about <em>your</em> estate, not a general article.
              </p>
              <div className="mt-7 space-y-3">
                <div className="ml-auto max-w-[85%] rounded-3xl rounded-br-md bg-harbor-900 px-5 py-3.5 text-[13px] leading-6 text-white">
                  Do we need a lawyer for the Master's office?
                </div>
                <div className="mr-auto max-w-[92%] rounded-3xl rounded-bl-md bg-cream px-5 py-3.5 text-[13px] leading-6 text-black/65">
                  Not necessarily. This estate looks like it's under R250,000, which usually qualifies for the simpler
                  Letters of Authority route — you can do that yourself at the Master's office in Polokwane.
                </div>
              </div>
            </Card>
          </motion.div>

          {[
            { icon: Route, title: "Visual Journey Timeline", copy: "Nine stages, live progress, honest waiting times. The spatial home of the whole product." },
            { icon: FolderLock, title: "Document vault", copy: "Photograph a certificate once. It's filed against every institution that needs it." },
            { icon: Users, title: "Family circle", copy: "Executor, beneficiaries, attorney — each sees what's theirs to see." },
            { icon: FileText, title: "Institution directory", copy: "Every office, form and requirement — with what to bring and what happens next." },
          ].map((f, i) => (
            <motion.div key={f.title} {...rise} transition={{ ...rise.transition, delay: i * 0.06 }}>
              <Card className="h-full p-6 shadow-none transition duration-300 ease-settle hover:-translate-y-1 hover:shadow-card">
                <span className="grid size-10 place-items-center rounded-2xl bg-harbor-50 text-harbor-600"><f.icon size={18} /></span>
                <h3 className="mt-5 text-lg font-semibold">{f.title}</h3>
                <p className="mt-2 text-sm leading-6 text-black/50">{f.copy}</p>
              </Card>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ---------- Stories ---------- */}
      <section id="stories" className="scroll-mt-24 border-y border-black/[.06] bg-white py-20 sm:py-28">
        <div className="page-shell">
          <motion.div {...rise} className="max-w-2xl">
            <p className="eyebrow">Stories</p>
            <h2 className="mt-4 text-balance text-3xl font-semibold sm:text-[2.6rem]">From families who've been through it.</h2>
          </motion.div>
          <div className="mt-14 grid gap-5 md:grid-cols-3">
            {stories.map((s, i) => (
              <motion.div key={s.name} {...rise} transition={{ ...rise.transition, delay: i * 0.08 }}>
                <Card className="flex h-full flex-col justify-between p-7 shadow-none">
                  <p className="font-display text-[15px] italic leading-7 text-black/70">{s.quote}</p>
                  <div className="mt-7 flex items-center gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-harbor-100 text-xs font-bold text-harbor-600">{s.initials}</span>
                    <div>
                      <p className="text-sm font-semibold">{s.name}</p>
                      <p className="record text-[10.5px] text-black/40">{s.role}</p>
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- CTA ---------- */}
      <section className="page-shell py-20 sm:py-28">
        <motion.div {...rise} className="relative overflow-hidden rounded-[2.5rem] bg-ember-50 px-6 py-16 text-center sm:px-16">
          <div className="noise absolute inset-0 opacity-40" />
          <div className="relative mx-auto max-w-2xl">
            <h2 className="text-balance text-4xl font-semibold sm:text-5xl">You don't have to know what to do.</h2>
            <p className="mx-auto mt-5 max-w-lg text-[17px] leading-8 text-black/55">
              Start a journey in under two minutes. We'll take it from there, one step at a time.
            </p>
            <Button size="lg" className="mt-8" asChild><Link to="/journey">Start a Journey <ArrowRight size={17} /></Link></Button>
            <p className="record mt-4 text-[10px] text-black/35">Prototype experience · Institutional results shown are demonstration data</p>
          </div>
        </motion.div>
      </section>
    </>
  );
}
