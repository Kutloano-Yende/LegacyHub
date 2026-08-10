export const demoCase = {
  name: "John Mokoena",
  age: 58,
  province: "Gauteng",
  employer: "Eskom",
  maritalStatus: "Married",
  dateOfDeath: "2 August 2026",
  caseReference: "LH-2026-0802-JM",
} as const;

export type JourneyStatus = "complete" | "current" | "upcoming";

export type JourneyStep = {
  id?: string;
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
    status: "complete", date: "Registered 3 August",
    description: "A doctor or the funeral parlour issues the DHA-1663 notification of death, and Home Affairs registers it.",
    documents: ["DHA-1663 notification of death", "ID of the deceased", "ID of the informant"],
    nextStep: "Nothing further — this stage is closed.",
  },
  {
    title: "Death certificate issued", owner: "Department of Home Affairs",
    status: "complete", date: "Issued 4 August",
    description: "The abridged certificate is usually issued the same day; the unabridged version takes longer and is the one most institutions want.",
    documents: ["Abridged death certificate", "Unabridged death certificate"],
    nextStep: "Order extra certified copies — most institutions keep one.",
  },
  {
    title: "Funeral arrangements", owner: "Funeral parlour · policy providers",
    status: "complete", date: "Held 6 August",
    description: "Burial or cremation, and any funeral policy claim. Funeral policies typically pay within 48 hours of a valid claim.",
    documents: ["Funeral policy schedule", "Death certificate", "Claimant ID"],
    nextStep: "Keep the invoice — funeral costs are claimable against the estate.",
  },
  {
    title: "Estate reported to the Master", owner: "Master of the High Court",
    status: "current", date: "~14 days to report",
    description: "The J294 death notice and supporting documents are lodged so the Master can review the estate. Reporting is generally expected soon after death where the deceased left assets and/or a will.",
    documents: ["J294 death notice", "Original will, if there is one", "Inventory of assets (J243)", "Certified ID of the deceased"],
    nextStep: "Report to the Master office in the province where the deceased lived, not where you live.",
  },
  {
    // Death registration and estate administration are separate processes: this
    // appointment is the transition the Master makes before administration can begin.
    title: "Representative appointed", owner: "Master of the High Court",
    status: "upcoming", date: "~21 working days",
    description: "The Master appoints the estate representative and issues the appointing document — Letters of Executorship, or Letters of Authority for a small estate. Administration can only begin once this has been issued.",
    documents: ["Acceptance of trust as executor (J190)", "Certified ID of the nominated representative", "Bond of security, if the Master requires one"],
    nextStep: "Wait for the Master's appointment. Administration of the estate begins once it is issued.",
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

export type ResourceGroup = "Government" | "Financial" | "Legal";

export type Resource = {
  name: string;
  group: ResourceGroup;
  blurb: string;
  documents: string[];
  time: string;
  nextStep: string;
};

/** Grouped by type, not alphabetically — families think in "who do I still owe a call to". */
export const resources: Resource[] = [
  {
    name: "Department of Home Affairs", group: "Government",
    blurb: "Registers the death and issues both the abridged and unabridged death certificates. Everything downstream depends on this.",
    documents: ["DHA-1663 notification of death", "ID of the deceased", "ID of the informant"],
    time: "Same day (abridged) · 6–8 weeks (unabridged)",
    nextStep: "Order at least six certified copies — most institutions keep one and won't return it.",
  },
  {
    name: "Master of the High Court", group: "Government",
    blurb: "Appoints the executor and oversees the estate. Issues Letters of Executorship, or Letters of Authority for estates under R250,000.",
    documents: ["J294 death notice", "Original will", "Inventory of assets (J243)", "Acceptance of trust (J190)"],
    time: "~21 working days to appointment",
    nextStep: "Go to the office in the province where the deceased lived, not where you live.",
  },
  {
    name: "SARS", group: "Government",
    blurb: "The estate needs a final tax return, and the deceased's tax affairs must be settled before the estate can be closed.",
    documents: ["Tax number", "Letters of Executorship", "Last return submitted"],
    time: "2–6 months",
    nextStep: "Register the estate as a separate taxpayer once you have Letters of Executorship.",
  },
  {
    name: "Banks", group: "Financial",
    blurb: "Accounts are frozen on notification. The executor opens a dedicated estate late account for all estate money.",
    documents: ["Death certificate", "Letters of Executorship", "Executor ID"],
    time: "1–3 weeks",
    nextStep: "Ask specifically about credit life cover on any bond or vehicle finance — it often settles the debt.",
  },
  {
    name: "Retirement funds", group: "Financial",
    blurb: "Distributed under Section 37C of the Pension Funds Act. Trustees decide the split between dependants — the will does not govern this.",
    documents: ["Fund membership number", "Death certificate", "Dependant declaration", "IDs of all dependants"],
    time: "4–6 months",
    nextStep: "Notify the fund immediately. This is the longest clock in the whole journey.",
  },
  {
    name: "Insurers & FSCA", group: "Financial",
    blurb: "Life, funeral and credit life policies. The FSCA's unclaimed benefits search can find policies the family doesn't know about.",
    documents: ["Policy schedules", "Death certificate", "Beneficiary IDs", "Claim forms"],
    time: "48 hours (funeral) · 2–8 weeks (life)",
    nextStep: "Run an FSCA unclaimed benefits search — it is free and frequently finds forgotten cover.",
  },
  {
    name: "Deeds Office", group: "Legal",
    blurb: "Transfers fixed property to the heirs once the liquidation and distribution account is approved.",
    documents: ["Title deed", "Rates clearance certificate", "Approved L&D account", "Transfer duty exemption"],
    time: "3–4 months",
    nextStep: "Appoint a conveyancer — this is the one stage that legally requires a professional.",
  },
  {
    name: "Legal Aid South Africa", group: "Legal",
    blurb: "Free legal assistance for families who qualify on means, including help with contested estates and disputed wills.",
    documents: ["Proof of income", "Death certificate", "ID"],
    time: "Varies by office",
    nextStep: "Check the means test before booking — the threshold changes annually.",
  },
];


export const recentActivity = [
  { title: "Death certificate added", source: "Document vault", time: "Today, 09:42" },
  { title: "J294 death notice drafted", source: "Family Guide", time: "Yesterday, 16:20" },
  { title: "Aisha Khan invited as attorney", source: "Family circle", time: "Yesterday, 11:05" },
];

export type DocumentStatus = "uploaded" | "missing" | "required" | "verified" | "not_applicable";
export type DocumentCategory = "Identity" | "Estate" | "Benefits" | "Insurance" | "Property";

export type CaseDocument = {
  id: string;
  name: string;
  category: DocumentCategory;
  status: DocumentStatus;
  mimeType?: string;
  sizeBytes?: number;
  storagePath?: string;
  previewUrl?: string;
  createdAt?: string;
  isDemo?: boolean;
};

export const demoDocuments: CaseDocument[] = [
  { id: "demo-death-certificate", name: "Death certificate", category: "Identity", status: "uploaded", mimeType: "application/pdf", sizeBytes: 842_000, createdAt: "2026-08-03T09:42:00Z", isDemo: true },
  { id: "demo-id-copy", name: "Certified ID copy", category: "Identity", status: "uploaded", mimeType: "application/pdf", sizeBytes: 516_000, createdAt: "2026-08-03T10:12:00Z", isDemo: true },
  { id: "demo-j294", name: "J294 death notice", category: "Estate", status: "uploaded", mimeType: "application/pdf", sizeBytes: 390_000, createdAt: "2026-08-04T14:20:00Z", isDemo: true },
  { id: "demo-will", name: "Original will", category: "Estate", status: "missing", isDemo: true },
  { id: "demo-pension", name: "Eskom retirement fund statement", category: "Benefits", status: "missing", isDemo: true },
  { id: "demo-policy", name: "Life policy schedules", category: "Insurance", status: "missing", isDemo: true },
  { id: "demo-title-deed", name: "Property title deed", category: "Property", status: "missing", isDemo: true },
];

export type Benefit = {
  id: string;
  category: "Retirement" | "Employer" | "Insurance" | "Government" | "Credit";
  title: string;
  provider: string;
  eligibility: string;
  status: "High potential" | "Investigating" | "Documents needed";
  requiredDocuments: string[];
  nextAction: string;
};

export const demoBenefits: Benefit[] = [
  {
    id: "eskom-fund",
    category: "Retirement",
    title: "Retirement fund death benefit",
    provider: "Eskom Pension and Provident Fund · demonstration match",
    eligibility: "John's employment at Eskom indicates that a Section 37C dependant benefit may apply. Trustees make the final allocation after tracing dependants.",
    status: "High potential",
    requiredDocuments: ["Death certificate", "Fund membership number", "Dependant declaration", "IDs of all dependants"],
    nextAction: "Ask Eskom HR for the fund membership number and notify the fund administrator.",
  },
  {
    id: "group-life",
    category: "Employer",
    title: "Employer group life cover",
    provider: "Eskom employee benefits · demonstration check",
    eligibility: "Many employer benefit packages include group life or funeral cover. The policy and cover amount must be confirmed with HR.",
    status: "Investigating",
    requiredDocuments: ["Death certificate", "Employee number", "Beneficiary IDs", "Bank confirmation letter"],
    nextAction: "Request John's benefits schedule and claim forms from Eskom HR.",
  },
  {
    id: "life-cover",
    category: "Insurance",
    title: "Personal life and funeral policies",
    provider: "Mock insurance providers · no live policy search",
    eligibility: "Bank statements and debit orders can reveal active premiums. Beneficiary nominations govern payment outside the estate in many cases.",
    status: "Documents needed",
    requiredDocuments: ["Policy schedules", "Death certificate", "Claimant ID", "Bank confirmation letter"],
    nextAction: "Review twelve months of bank statements for insurer debit orders.",
  },
  {
    id: "uif-benefit",
    category: "Government",
    title: "UIF dependant benefit",
    provider: "Department of Employment and Labour · demonstration guidance",
    eligibility: "A surviving spouse or qualifying dependant may claim if contributions were made and statutory time limits are met.",
    status: "Investigating",
    requiredDocuments: ["Death certificate", "Marriage certificate", "UI-19", "Claimant banking details"],
    nextAction: "Confirm UIF contribution history with Eskom payroll and obtain the UI-19.",
  },
  {
    id: "credit-life",
    category: "Credit",
    title: "Credit life on loans or bond",
    provider: "Major South African bank · generic demonstration data",
    eligibility: "Credit agreements sometimes include cover that settles all or part of the outstanding balance after death.",
    status: "Documents needed",
    requiredDocuments: ["Credit agreement", "Death certificate", "Letters of Executorship or Authority"],
    nextAction: "Ask each lender for a written credit-life assessment before settling debt from the estate.",
  },
];

export type DemoNotification = {
  id: string;
  title: string;
  detail: string;
  dueLabel: string;
  overdue: boolean;
};

export const demoNotifications: DemoNotification[] = [
  { id: "master-follow-up", title: "Follow up with the Master's Office", detail: "The estimated response window for the J294 submission has passed.", dueLabel: "Overdue by 2 days", overdue: true },
  { id: "fund-notice", title: "Notify the retirement fund", detail: "This can run in parallel with estate reporting and may save several months.", dueLabel: "Due tomorrow", overdue: false },
];
