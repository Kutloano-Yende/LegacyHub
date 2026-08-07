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

export const journeySteps = [
  { title: "Death registration", description: "Death registered with the Department of Home Affairs and supporting particulars captured.", status: "complete", owner: "Home Affairs", date: "Completed 3 Aug" },
  { title: "Death certificate", description: "Official death certificate received and securely added to the family document vault.", status: "complete", owner: "Home Affairs", date: "Completed 5 Aug" },
  { title: "Employer notification", description: "Notify Eskom and request employment benefits, pension and group-life documentation.", status: "current", owner: "Eskom HR", date: "Recommended today" },
  { title: "Estate administration", description: "Report the estate and prepare the required documents for the Master’s Office.", status: "current", owner: "Master’s Office", date: "Due within 14 days" },
  { title: "Benefits & insurance", description: "Trace retirement, pension, group-life and personal insurance benefits.", status: "upcoming", owner: "Fund administrators", date: "Next step" },
  { title: "Banking, tax & property", description: "Coordinate bank accounts, SARS obligations and the property transfer process.", status: "upcoming", owner: "Multiple institutions", date: "After estate authority" },
] as const;

export const resources = [
  { icon: FileBadge, category: "Home Affairs", title: "Registering a death in South Africa", time: "7 min guide", tone: "bg-[#e8eef8] text-[#4a6485]" },
  { icon: Landmark, category: "Estate administration", title: "Reporting an estate to the Master’s Office", time: "10 min guide", tone: "bg-coral-50 text-coral-500" },
  { icon: BadgeCent, category: "Retirement benefits", title: "Finding pension and employer-linked benefits", time: "8 min guide", tone: "bg-sage-100 text-sage-600" },
  { icon: ShieldCheck, category: "Insurance", title: "Documents insurers commonly request", time: "6 min guide", tone: "bg-[#f4ecdf] text-[#8a6c44]" },
  { icon: WalletCards, category: "Banking & tax", title: "Informing banks and understanding SARS steps", time: "9 min guide", tone: "bg-[#ede8f7] text-[#725f94]" },
  { icon: Building2, category: "Property", title: "What happens to property after death", time: "11 min guide", tone: "bg-[#e5f2f0] text-[#4e7a74]" },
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
