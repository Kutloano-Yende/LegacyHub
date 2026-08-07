import { BadgeCent, Building2, FileBadge, Landmark, ShieldCheck, WalletCards } from "lucide-react";

export const demoCase = {
  name: "John Mokoena",
  age: 58,
  province: "Gauteng",
  employer: "Eskom",
  maritalStatus: "Married",
  dateOfDeath: "2 August 2026",
  caseReference: "LH-2026-0802-JM",
  progress: 68,
} as const;

export type JourneyStatus = "complete" | "current" | "upcoming";

export type JourneyStep = {
  title: string;
  description: string;
  status: JourneyStatus;
  owner: string;
  /** Typical duration, or the completion date once the stage is done. */
  date: string;
  documents: string[];
  nextStep: string;
};

/**
 * The nine stages of a South African deceased estate, in the order a family
 * actually encounters them. Durations are typical ranges, not guarantees —
 * the point is to make waiting legible rather than to promise a date.
 */
export const journeySteps: JourneyStep[] = [
  {
    title: "Death registered", owner: "Department of Home Affairs",
    status: "complete", date: "Registered 16 March",
    description: "A doctor or the funeral parlour issues the DHA-1663 notification of death, and Home Affairs registers it.",
    documents: ["DHA-1663 notification of death", "ID of the deceased", "ID of the informant"],
    nextStep: "Nothing further — this stage is closed.",
  },
  {
    title: "Death certificate issued", owner: "Department of Home Affairs",
    status: "complete", date: "Issued 19 March",
    description: "The abridged certificate is usually issued the same day; the unabridged version takes longer and is the one most institutions want.",
    documents: ["Abridged death certificate", "Unabridged death certificate"],
    nextStep: "Order extra certified copies — most institutions keep one.",
  },
  {
    title: "Funeral arrangements", owner: "Funeral parlour · policy providers",
    status: "complete", date: "Held 24 March",
    description: "Burial or cremation, and any funeral policy claim. Funeral policies typically pay within 48 hours of a valid claim.",
    documents: ["Funeral policy schedule", "Death certificate", "Claimant ID"],
    nextStep: "Keep the invoice — funeral costs are claimable against the estate.",
  },
  {
    title: "Estate reported to the Master", owner: "Master of the High Court",
    status: "current", date: "~21 working days",
    description: "The J294 death notice and supporting documents are lodged. The Master appoints an executor and issues Letters of Executorship, or Letters of Authority for estates under R250,000.",
    documents: ["J294 death notice", "Original will, if there is one", "Inventory of assets (J243)", "Acceptance of trust (J190)"],
    nextStep: "Wait for Letters of Executorship. We'll alert you the moment it's issued.",
  },
  {
    title: "Retirement & group benefits", owner: "Fund administrator · employer",
    status: "upcoming", date: "4–6 months",
    description: "Retirement funds are distributed under Section 37C of the Pension Funds Act — the trustees decide, not the will. This runs on its own clock and can start now.",
    documents: ["Fund membership number", "Death certificate", "Dependant declaration form", "IDs of all dependants"],
    nextStep: "Contact the fund now rather than waiting for the Master — the two processes run in parallel.",
  },
  {
    title: "Insurance & policy claims", owner: "Insurers · UIF",
    status: "upcoming", date: "2–8 weeks",
    description: "Life cover, credit life on any bonds or vehicle finance, and the UIF death benefit if the deceased was employed.",
    documents: ["Policy schedules", "Death certificate", "Beneficiary IDs", "Bank confirmation letter"],
    nextStep: "Check for credit life cover on the bond — it is frequently forgotten and can settle the home loan.",
  },
  {
    title: "Estate administration", owner: "Master of the High Court",
    status: "upcoming", date: "6–12 months",
    description: "Creditors are advertised, debts settled, and a liquidation and distribution account is submitted to the Master for approval.",
    documents: ["Liquidation & distribution account", "Creditor advertisements", "Estate bank account statements"],
    nextStep: "The estate must be advertised for creditors for 30 days before the account can be lodged.",
  },
  {
    title: "Property transfer", owner: "Deeds Office",
    status: "upcoming", date: "3–4 months",
    description: "Transfer of fixed property to the heirs. A conveyancer is legally required for this stage.",
    documents: ["Title deed", "Rates clearance certificate", "Approved L&D account", "Transfer duty exemption"],
    nextStep: "Appoint a conveyancer — this is the one stage that requires a legal professional.",
  },
  {
    title: "Completion", owner: "Master of the High Court",
    status: "upcoming", date: "—",
    description: "The estate is finalised, assets distributed, and the file is closed at the Master's office.",
    documents: ["Master's filing notice", "Final distribution confirmations"],
    nextStep: "Your journey is archived, not deleted — it stays available as a record.",
  },
];

export const resources = [
  { icon: FileBadge, category: "Home Affairs", title: "Registering a death in South Africa", time: "7 min guide", tone: "bg-harbor-50 text-harbor-600" },
  { icon: Landmark, category: "Estate administration", title: "Reporting an estate to the Master’s Office", time: "10 min guide", tone: "bg-coral-50 text-coral-500" },
  { icon: BadgeCent, category: "Retirement benefits", title: "Finding pension and employer-linked benefits", time: "8 min guide", tone: "bg-sage-100 text-sage-600" },
  { icon: ShieldCheck, category: "Insurance", title: "Documents insurers commonly request", time: "6 min guide", tone: "bg-ember-50 text-ember-600" },
  { icon: WalletCards, category: "Banking & tax", title: "Informing banks and understanding SARS steps", time: "9 min guide", tone: "bg-harbor-100 text-harbor-500" },
  { icon: Building2, category: "Property", title: "What happens to property after death", time: "11 min guide", tone: "bg-fynbos-50 text-fynbos-600" },
];

export const progressData = [
  { day: "2 Aug", progress: 10 }, { day: "3 Aug", progress: 24 }, { day: "4 Aug", progress: 31 },
  { day: "5 Aug", progress: 48 }, { day: "6 Aug", progress: 55 }, { day: "7 Aug", progress: 68 },
];

export const caseAreas = [
  { label: "Estate", detail: "Reporting in preparation", value: 42, tone: "coral" },
  { label: "Benefits", detail: "3 potential sources identified", value: 60, tone: "sage" },
  { label: "Insurance", detail: "2 policies to verify", value: 35, tone: "neutral" },
  { label: "Property", detail: "1 Gauteng property recorded", value: 18, tone: "neutral" },
] as const;

export const recentActivity = [
  { title: "Death certificate added", source: "Document vault", time: "Today, 09:42" },
  { title: "Eskom identified as employer", source: "Family intake", time: "Yesterday, 16:18" },
  { title: "Estate document checklist created", source: "Legacy AI", time: "Yesterday, 16:20" },
];
