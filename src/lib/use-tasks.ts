import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { friendlyError, supabase, type TaskRow } from "@/lib/supabase";

const demoTasks: JourneyTask[] = [
  { id: "demo-0", label: "Upload the certified ID copy for the Master's Office", done: true, dueDate: "2026-08-04", isDemo: true },
  { id: "demo-1", label: "Confirm executor details with the attorney", done: false, dueDate: "2026-08-05", isDemo: true },
  { id: "demo-2", label: "Call the retirement fund for the membership number", done: false, dueDate: "2026-08-08", isDemo: true },
];

export type JourneyTask = {
  id: string;
  label: string;
  done: boolean;
  dueDate?: string | null;
  isDemo?: boolean;
};

export function useTasks(journeyId: string | null, isDemo: boolean) {
  const { user } = useAuth();
  const initialDemo = useMemo<JourneyTask[]>(() => demoTasks.map((task) => ({ ...task })), []);
  const [tasks, setTasks] = useState<JourneyTask[]>(initialDemo);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (isDemo || !journeyId || !user || !supabase) {
      setTasks(initialDemo);
      setLoading(false);
      setError(null);
      return;
    }
    setLoading(true);
    const { data, error: queryError } = await supabase
      .from("tasks")
      .select("id,journey_id,stage_id,label,done,due_date,created_at")
      .eq("journey_id", journeyId)
      .order("created_at");
    setLoading(false);
    if (queryError) {
      setError(friendlyError(queryError.message));
      return;
    }
    setTasks((data as TaskRow[] | null)?.map((task) => ({ id: task.id, label: task.label, done: task.done, dueDate: task.due_date })) ?? []);
    setError(null);
  }, [initialDemo, isDemo, journeyId, user]);

  useEffect(() => { void load(); }, [load]);

  async function add(label: string, dueDate?: string): Promise<string | null> {
    const clean = label.trim();
    if (clean.length < 3) return "Use at least 3 characters for the task.";
    if (clean.length > 180) return "Keep the task under 180 characters.";
    if (isDemo || !journeyId || !user || !supabase) {
      setTasks((current) => [...current, { id: `demo-${crypto.randomUUID()}`, label: clean, done: false, dueDate: dueDate || null, isDemo: true }]);
      return null;
    }
    const { data, error: insertError } = await supabase
      .from("tasks")
      .insert({ journey_id: journeyId, label: clean, done: false, due_date: dueDate || null })
      .select("id,journey_id,stage_id,label,done,due_date,created_at")
      .single();
    if (insertError) return friendlyError(insertError.message);
    const task = data as TaskRow;
    setTasks((current) => [...current, { id: task.id, label: task.label, done: task.done, dueDate: task.due_date }]);
    return null;
  }

  async function toggle(task: JourneyTask): Promise<string | null> {
    const nextDone = !task.done;
    setTasks((current) => current.map((item) => item.id === task.id ? { ...item, done: nextDone } : item));
    if (task.isDemo || isDemo || !supabase) return null;
    const { error: updateError } = await supabase.from("tasks").update({ done: nextDone }).eq("id", task.id);
    if (!updateError) return null;
    setTasks((current) => current.map((item) => item.id === task.id ? { ...item, done: task.done } : item));
    return friendlyError(updateError.message);
  }

  async function remove(task: JourneyTask): Promise<string | null> {
    const previous = tasks;
    setTasks((current) => current.filter((item) => item.id !== task.id));
    if (task.isDemo || isDemo || !supabase) return null;
    const { error: deleteError } = await supabase.from("tasks").delete().eq("id", task.id);
    if (!deleteError) return null;
    setTasks(previous);
    return friendlyError(deleteError.message);
  }

  return { tasks, loading, error, add, toggle, remove, refresh: load };
}
