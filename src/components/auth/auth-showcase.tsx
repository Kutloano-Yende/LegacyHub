import { motion } from "framer-motion";
import { FileText, FolderLock, HeartHandshake, ShieldCheck, Sparkles } from "lucide-react";
import { Brand } from "@/components/shared/brand";
import { journeySteps } from "@/data/mock";

const benefits = [
  { icon: HeartHandshake, label: "Guided Recovery Journey" },
  { icon: Sparkles, label: "AI Family Assistant" },
  { icon: FolderLock, label: "Secure Document Vault" },
  { icon: FileText, label: "Benefits & Estate Tracking" },
];

const demoProgress = Math.round(
  (journeySteps.filter((step) => step.status === "complete").length / journeySteps.length) * 100,
);

/** Code-native artwork keeps this experience distinctive, responsive and private. */
export function AuthShowcase() {
  return (
    <aside className="relative hidden min-h-screen overflow-hidden bg-harbor-900 px-8 py-8 text-white lg:flex lg:w-[55%] xl:px-12 xl:py-10">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_18%,rgba(221,175,123,.27),transparent_29%),radial-gradient(circle_at_79%_21%,rgba(144,112,201,.34),transparent_26%),radial-gradient(circle_at_51%_82%,rgba(94,144,130,.34),transparent_37%)]" />
      <div className="noise absolute inset-0 opacity-20" />
      <motion.div aria-hidden className="absolute -left-28 top-[33%] size-72 rounded-full bg-ember-400/20 blur-3xl" animate={{ x: [0, 24, 0], y: [0, -18, 0] }} transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }} />
      <motion.div aria-hidden className="absolute -right-20 bottom-12 size-80 rounded-full bg-violet-400/20 blur-3xl" animate={{ x: [0, -28, 0], y: [0, 20, 0] }} transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }} />

      <div className="relative z-10 flex w-full flex-col">
        <div className="flex items-center justify-between">
          <Brand light />
          <span className="record rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] text-white/75 backdrop-blur">South Africa · Private by design</span>
        </div>

        <div className="mx-auto flex w-full max-w-[42rem] flex-1 flex-col justify-center py-10">
          <motion.div initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}>
            <p className="eyebrow !text-amber-200">A clearer way forward</p>
            <h2 className="mt-4 max-w-xl text-balance font-display text-5xl font-semibold leading-[1.04] tracking-[-0.04em] xl:text-6xl">
              You hold the memories. <span className="text-amber-200">We help hold the rest.</span>
            </h2>
            <p className="mt-6 max-w-lg text-[15px] leading-7 text-white/75 xl:text-base">
              A calm, secure place for your family to organise the documents, institutions and next steps that follow a loss.
            </p>
          </motion.div>

          <div className="relative mt-10 h-[23rem] max-w-xl xl:h-[25rem]" aria-label="Abstract illustration of a family recovery journey">
            <svg aria-hidden viewBox="0 0 520 390" className="absolute inset-0 size-full overflow-visible">
              <defs>
                <linearGradient id="journey-line" x1="0" x2="1" y1="0" y2="0">
                  <stop stopColor="#e8c184" stopOpacity="0.25" />
                  <stop offset="0.5" stopColor="#f8e8c5" stopOpacity="0.95" />
                  <stop offset="1" stopColor="#b7ddcd" stopOpacity="0.35" />
                </linearGradient>
                <filter id="soft-glow"><feGaussianBlur stdDeviation="5" /></filter>
              </defs>
              <path d="M34 289C114 260 105 135 202 151s71 116 147 73 74-156 148-126" fill="none" stroke="url(#journey-line)" strokeDasharray="5 10" strokeLinecap="round" strokeWidth="2" />
              <circle cx="34" cy="289" r="5" fill="#e8c184" /><circle cx="202" cy="151" r="5" fill="#f8e8c5" /><circle cx="349" cy="224" r="5" fill="#f8e8c5" /><circle cx="497" cy="98" r="5" fill="#b7ddcd" />
              <circle cx="278" cy="193" r="75" fill="#dac8ff" fillOpacity=".14" filter="url(#soft-glow)" />
            </svg>

            <motion.div className="absolute left-[8%] top-[37%] w-40 rounded-3xl border border-white/20 bg-white/[.11] p-4 shadow-[0_24px_80px_rgba(0,0,0,.22)] backdrop-blur-xl" animate={{ y: [0, -8, 0], rotate: [-1.5, 1, -1.5] }} transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}>
              <div className="flex items-center gap-2"><span className="grid size-7 place-items-center rounded-xl bg-amber-200 text-harbor-900"><FileText size={14}/></span><span className="record text-[9px] uppercase tracking-[.14em] text-white/60">Documents</span></div>
              <div className="mt-4 space-y-2"><span className="block h-1.5 w-4/5 rounded-full bg-white/70"/><span className="block h-1.5 w-full rounded-full bg-white/25"/><span className="block h-1.5 w-3/5 rounded-full bg-white/25"/></div>
              <p className="mt-3 text-[11px] font-semibold">Master's Office pack</p>
            </motion.div>

            <motion.div className="absolute left-1/2 top-[13%] grid size-40 -translate-x-1/2 place-items-center rounded-[2.5rem] border border-white/25 bg-white/[.13] shadow-[0_28px_90px_rgba(0,0,0,.25)] backdrop-blur-xl" animate={{ y: [0, -12, 0] }} transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}>
              <span className="absolute inset-3 rounded-[2rem] border border-white/20" />
              <span className="absolute inset-0 rounded-[2.5rem] bg-[radial-gradient(circle_at_35%_28%,rgba(255,255,255,.5),transparent_26%)]" />
              <div className="relative grid size-16 place-items-center rounded-3xl bg-gradient-to-br from-amber-100 to-amber-300 text-harbor-900 shadow-lg"><Sparkles size={29}/></div>
              <p className="absolute bottom-5 record text-[9px] uppercase tracking-[.16em] text-white/80">Family guide</p>
            </motion.div>

            <motion.div className="absolute right-[4%] top-[43%] w-44 rounded-3xl border border-white/20 bg-white/[.11] p-4 shadow-[0_24px_80px_rgba(0,0,0,.22)] backdrop-blur-xl" animate={{ y: [0, 8, 0], rotate: [1.5, -1, 1.5] }} transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}>
              <div className="flex items-center justify-between"><span className="record text-[9px] uppercase tracking-[.14em] text-white/60">Journey</span><span className="size-2 rounded-full bg-fynbos-400 shadow-[0_0_14px_rgba(126,154,114,.9)]"/></div>
              <p className="mt-3 text-[11px] font-semibold">Next: Retirement benefits</p>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/15"><motion.span className="block h-full rounded-full bg-amber-200" initial={{ width: 0 }} animate={{ width: `${demoProgress}%` }} transition={{ duration: 1.2, delay: .4 }} /></div>
              <p className="record mt-2 text-[10px] text-white/60">{demoProgress}% complete</p>
            </motion.div>

            <div className="absolute bottom-0 left-1/2 flex -translate-x-1/2 items-end gap-3">
              <span className="size-16 rounded-[1.6rem] border-4 border-harbor-900 bg-amber-100 shadow-[0_14px_32px_rgba(0,0,0,.22)]" />
              <span className="mb-1 size-20 rounded-[2rem] border-4 border-harbor-900 bg-fynbos-100 shadow-[0_14px_32px_rgba(0,0,0,.22)]" />
              <span className="size-16 rounded-[1.6rem] border-4 border-harbor-900 bg-violet-200 shadow-[0_14px_32px_rgba(0,0,0,.22)]" />
            </div>
          </div>

          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {benefits.map(({ icon: Icon, label }) => <div key={label} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[.07] px-3.5 py-3 backdrop-blur"><span className="grid size-7 place-items-center rounded-xl bg-white/12 text-amber-100"><Icon size={14}/></span><span className="text-[11.5px] font-semibold text-white/85">{label}</span></div>)}
          </div>
        </div>

        <div className="flex items-center gap-3 text-[11px] text-white/65"><span className="grid size-7 place-items-center rounded-full border border-white/15 bg-white/10 text-amber-100"><ShieldCheck size={14}/></span><span>POPIA-conscious privacy · Built to support every family member</span></div>
      </div>
    </aside>
  );
}
