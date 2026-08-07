import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Clock, FileText, Landmark, Scale, Search, Wallet } from "lucide-react";
import { PageHeading } from "@/components/shared/page-heading";
import { StatusBadge } from "@/components/shared/status-badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { resources, type Resource, type ResourceGroup } from "@/data/mock";
import { cn } from "@/lib/utils";

const groups: { key: ResourceGroup | "All"; icon: typeof Landmark }[] = [
  { key: "All", icon: Search },
  { key: "Government", icon: Landmark },
  { key: "Financial", icon: Wallet },
  { key: "Legal", icon: Scale },
];

const groupTone: Record<ResourceGroup, string> = {
  Government: "bg-harbor-50 text-harbor-600",
  Financial: "bg-fynbos-50 text-fynbos-600",
  Legal: "bg-ember-50 text-ember-600",
};

export function ResourcesPage() {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<ResourceGroup | "All">("All");
  const [open, setOpen] = useState<Resource | null>(null);

  const filtered = useMemo(
    () =>
      resources.filter(
        (r) =>
          (group === "All" || r.group === group) &&
          (r.name + r.blurb).toLowerCase().includes(query.toLowerCase()),
      ),
    [query, group],
  );

  return (
    <div className="page-shell py-12 sm:py-16">
      <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
        <div>
          <div className="mb-4 flex flex-wrap gap-2">
            <StatusBadge tone="neutral">South Africa</StatusBadge>
            <StatusBadge tone="neutral">Demonstration guidance</StatusBadge>
          </div>
          <PageHeading
            eyebrow="Institution directory"
            title="Every office, form and requirement."
            description="What each institution needs, what it costs you in time, and the one thing worth knowing before you go."
          />
        </div>
        <label className="relative block w-full lg:max-w-sm">
          <span className="sr-only">Search institutions</span>
          <Search aria-hidden className="absolute left-4 top-1/2 -translate-y-1/2 text-black/60" size={17} />
          <Input className="pl-11" placeholder="Search institutions" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
      </div>

      {/* Grouped by type — matches how families think about who's left to call. */}
      <div className="mt-8 flex flex-wrap gap-2">
        {groups.map((g) => (
          <button
            key={g.key}
            onClick={() => setGroup(g.key)}
            aria-pressed={group === g.key}
            className={cn(
              "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[13px] font-medium transition",
              group === g.key
                ? "border-harbor-600 bg-harbor-600 text-white"
                : "border-black/10 bg-white text-black/55 hover:border-harbor-400 hover:text-harbor-600",
            )}
          >
            <g.icon size={14} /> {g.key}
          </button>
        ))}
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((r, i) => (
          <motion.div
            key={r.name}
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.04, duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            <button
              onClick={() => setOpen(open?.name === r.name ? null : r)}
              className="h-full w-full text-left"
              aria-expanded={open?.name === r.name}
            >
              <Card className={cn(
                "flex h-full flex-col p-6 transition duration-300 ease-settle hover:-translate-y-1 hover:shadow-lift",
                open?.name === r.name && "border-harbor-600 shadow-lift",
              )}>
                <div className="flex items-start justify-between gap-3">
                  <span className={cn("rounded-full px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wider", groupTone[r.group])}>
                    {r.group}
                  </span>
                  <ArrowRight size={16} className={cn("shrink-0 text-black/60 transition", open?.name === r.name && "rotate-90 text-harbor-600")} />
                </div>
                <h2 className="mt-4 font-display text-lg font-semibold leading-snug">{r.name}</h2>
                <p className="mt-2 flex-1 text-[13px] leading-6 text-black/60">{r.blurb}</p>
                <div className="record mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10.5px] text-black/60">
                  <span className="flex items-center gap-1.5"><Clock size={12} /> {r.time}</span>
                  <span className="flex items-center gap-1.5"><FileText size={12} /> {r.documents.length} documents</span>
                </div>
              </Card>
            </button>
          </motion.div>
        ))}
      </div>

      {/* Same four-part shape every time, so the eye learns where to look. */}
      {open && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="mt-6">
          <Card className="p-7">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className={cn("rounded-full px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wider", groupTone[open.group])}>{open.group}</span>
                <h2 className="mt-3 font-display text-2xl font-semibold">{open.name}</h2>
              </div>
              <button onClick={() => setOpen(null)} className="text-[13px] font-medium text-black/60 hover:text-ink">Close</button>
            </div>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-black/55">{open.blurb}</p>

            <div className="mt-7 grid gap-7 sm:grid-cols-3">
              <div>
                <p className="eyebrow">Required documents</p>
                <ul className="mt-3 space-y-2">
                  {open.documents.map((d) => (
                    <li key={d} className="flex gap-2.5 text-[13px] leading-5 text-black/55">
                      <FileText size={13} className="mt-0.5 shrink-0 text-black/60" /> {d}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="eyebrow">Estimated time</p>
                <p className="record mt-3 text-[13px] leading-6 text-black/55">{open.time}</p>
              </div>
              <div>
                <p className="eyebrow">Next step</p>
                <p className="mt-3 text-[13px] leading-6 text-black/55">{open.nextStep}</p>
              </div>
            </div>
          </Card>
        </motion.div>
      )}

      {filtered.length === 0 && (
        <div className="mt-10 rounded-3xl border border-dashed border-black/10 py-20 text-center">
          <p className="font-semibold">No institutions found</p>
          <p className="mt-1 text-sm text-black/60">Try a different name, or clear the filter.</p>
        </div>
      )}

      <p className="mt-8 text-[10px] leading-5 text-black/60">
        These resources provide general demonstration information only. Requirements, forms and timelines must be
        confirmed directly with the relevant South African institution or a qualified professional.
      </p>
    </div>
  );
}
