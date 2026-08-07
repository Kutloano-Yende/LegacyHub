import { BookOpen, Brain, HeartHandshake, MessageCircleHeart, ShieldCheck, Sparkles } from "lucide-react";

export const journeySteps = [
  { title: "Acknowledgement", description: "Recognising what is happening with honesty and without judgement.", status: "complete", week: "Week 1–2" },
  { title: "Stabilisation", description: "Building a safe rhythm and a trusted circle of support.", status: "current", week: "Week 3–6" },
  { title: "Active recovery", description: "Practising new skills and restoring connection, one day at a time.", status: "upcoming", week: "Month 2–6" },
  { title: "Sustained wellbeing", description: "Growing confidence and creating a life beyond recovery.", status: "upcoming", week: "Ongoing" },
] as const;

export const resources = [
  { icon: Brain, category: "Understanding recovery", title: "What healing can look like", time: "6 min read", tone: "bg-[#e8eef8] text-[#4a6485]" },
  { icon: MessageCircleHeart, category: "Communication", title: "Starting a conversation with care", time: "8 min read", tone: "bg-coral-50 text-coral-500" },
  { icon: ShieldCheck, category: "Boundaries", title: "Support without losing yourself", time: "5 min read", tone: "bg-sage-100 text-sage-600" },
  { icon: HeartHandshake, category: "Family wellbeing", title: "Making room for your own needs", time: "7 min read", tone: "bg-[#f4ecdf] text-[#8a6c44]" },
  { icon: Sparkles, category: "Daily practices", title: "Small rituals that build hope", time: "4 min read", tone: "bg-[#ede8f7] text-[#725f94]" },
  { icon: BookOpen, category: "Stories", title: "A family’s path back to trust", time: "10 min read", tone: "bg-[#e5f2f0] text-[#4e7a74]" },
];

export const weeklyData = [
  { day: "Mon", wellbeing: 62 }, { day: "Tue", wellbeing: 68 }, { day: "Wed", wellbeing: 64 },
  { day: "Thu", wellbeing: 73 }, { day: "Fri", wellbeing: 76 }, { day: "Sat", wellbeing: 82 }, { day: "Sun", wellbeing: 79 },
];
