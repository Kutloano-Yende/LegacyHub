import { useMemo, useState } from "react";
import { demoNotifications, type DemoNotification } from "@/data/mock";
import type { JourneyTask } from "@/lib/use-tasks";

function readDismissed(key: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(window.localStorage.getItem(key) ?? "[]") as string[];
  } catch {
    return [];
  }
}

export function useReminders(journeyKey: string, tasks: JourneyTask[], isDemo: boolean) {
  const storageKey = `legacyhub-reminders-${journeyKey || "demo"}`;
  const [dismissed, setDismissed] = useState<string[]>(() => readDismissed(storageKey));

  const reminders = useMemo<DemoNotification[]>(() => {
    const source = isDemo ? demoNotifications : tasks
      .filter((task) => !task.done && task.dueDate)
      .map((task) => {
        const due = new Date(`${task.dueDate}T23:59:59`);
        const overdue = due.getTime() < Date.now();
        return {
          id: `task-${task.id}`,
          title: task.label,
          detail: overdue ? "This family task has passed its target date." : "This family task is approaching its target date.",
          dueLabel: overdue ? `Overdue since ${due.toLocaleDateString("en-ZA", { day: "numeric", month: "short" })}` : `Due ${due.toLocaleDateString("en-ZA", { day: "numeric", month: "short" })}`,
          overdue,
        };
      });
    return source.filter((reminder) => !dismissed.includes(reminder.id));
  }, [dismissed, isDemo, tasks]);

  function dismiss(id: string) {
    const next = [...dismissed, id];
    setDismissed(next);
    window.localStorage.setItem(storageKey, JSON.stringify(next));
  }

  return { reminders, dismiss };
}
