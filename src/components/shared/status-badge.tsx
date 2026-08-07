import { cn } from "@/lib/utils";

/**
 * Status is never carried by colour alone — every badge also states its status
 * in words, so the meaning survives colour blindness and greyscale printing.
 */
export function StatusBadge({
  children,
  tone = "sage",
}: {
  children: React.ReactNode;
  tone?: "sage" | "coral" | "fynbos" | "neutral";
}) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-3 py-1 text-xs font-semibold",
        tone === "sage" && "bg-harbor-100 text-harbor-600",
        tone === "coral" && "bg-ember-50 text-ember-600",
        tone === "fynbos" && "bg-fynbos-50 text-fynbos-600",
        tone === "neutral" && "bg-black/5 text-black/55",
      )}
    >
      {children}
    </span>
  );
}
