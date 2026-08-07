import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, BadgeCheck, BriefcaseBusiness, Building2, Check, FileText, Landmark, Search, ShieldCheck, WalletCards } from "lucide-react";
import { Link } from "react-router-dom";
import { DemoBanner } from "@/components/shared/demo-banner";
import { PageHeading } from "@/components/shared/page-heading";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { demoBenefits, type Benefit } from "@/data/mock";
import { useJourney } from "@/lib/use-journey";
import { cn } from "@/lib/utils";

const groups: Array<{ label: Benefit["category"] | "All"; icon: typeof Search }> = [
  { label: "All", icon: Search },
  { label: "Retirement", icon: WalletCards },
  { label: "Employer", icon: BriefcaseBusiness },
  { label: "Insurance", icon: ShieldCheck },
  { label: "Government", icon: Landmark },
  { label: "Credit", icon: Building2 },
];

export function BenefitsPage() {
  const journey = useJourney();
  const [group, setGroup] = useState<Benefit["category"] | "All">("All");
  const visible = useMemo(() => group === "All" ? demoBenefits : demoBenefits.filter((benefit) => benefit.category === group), [group]);

  return (
    <div className="page-shell py-12 sm:py-16">
      <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
        <div>
          <div className="mb-4 flex flex-wrap gap-2"><StatusBadge tone="neutral">Prototype benefit checks</StatusBadge><StatusBadge tone="neutral">No live institution access</StatusBadge></div>
          <PageHeading eyebrow={`${journey.name} · Potential benefits`} title="Find every benefit worth investigating." description="One clear view of retirement, employer, insurance, government and credit-linked benefits that may apply to this family." />
        </div>
        <Button asChild><Link to="/guide">Ask the Family Guide <ArrowRight size={16}/></Link></Button>
      </div>

      {journey.isDemo && <DemoBanner className="mt-8" />}

      <div className="mt-8 flex flex-wrap gap-2" aria-label="Filter benefit categories">
        {groups.map((item) => <button key={item.label} onClick={() => setGroup(item.label)} aria-pressed={group === item.label} className={cn("inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[12.5px] font-semibold transition", group === item.label ? "border-harbor-600 bg-harbor-600 text-white" : "border-black/10 bg-white text-black/55 hover:border-harbor-400 hover:text-harbor-600")}><item.icon size={14}/>{item.label}</button>)}
      </div>

      <div className="mt-8 grid gap-5 lg:grid-cols-2">
        {visible.map((benefit, index) => (
          <motion.div key={benefit.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * .05 }}>
            <Card className="h-full p-6 sm:p-7">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <span className="grid size-11 place-items-center rounded-2xl bg-harbor-50 text-harbor-600"><BadgeCheck size={19}/></span>
                <StatusBadge tone={benefit.status === "High potential" ? "fynbos" : benefit.status === "Documents needed" ? "coral" : "neutral"}>{benefit.status}</StatusBadge>
              </div>
              <p className="eyebrow mt-5">{benefit.category}</p>
              <h2 className="mt-2 font-display text-xl font-semibold">{benefit.title}</h2>
              <p className="record mt-1 text-[10.5px] leading-5 text-black/60">{benefit.provider}</p>
              <p className="mt-4 text-sm leading-6 text-black/55">{benefit.eligibility}</p>
              <div className="mt-5 rounded-2xl bg-cream p-4">
                <p className="eyebrow text-black/60">Required documents</p>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">{benefit.requiredDocuments.map((document) => <li key={document} className="flex items-start gap-2 text-[12px] leading-5 text-black/55"><FileText size={13} className="mt-0.5 shrink-0 text-black/60"/>{document}</li>)}</ul>
              </div>
              <div className="mt-5 flex items-start gap-3 border-t border-black/[.06] pt-5"><span className="grid size-7 shrink-0 place-items-center rounded-full bg-fynbos-50 text-fynbos-600"><Check size={13}/></span><div><p className="eyebrow text-black/60">Recommended next action</p><p className="mt-1 text-[13px] leading-6 text-black/60">{benefit.nextAction}</p></div></div>
            </Card>
          </motion.div>
        ))}
      </div>

      <p className="mt-8 text-[10px] leading-5 text-black/60">All matches, eligibility notes and provider references are demonstration guidance based on the John Mokoena case. LegacyHub has not queried Eskom, a fund, bank, insurer or government database. Confirm every benefit directly with the relevant institution.</p>
    </div>
  );
}
