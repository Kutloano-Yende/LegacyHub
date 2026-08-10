import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createJourney, deleteJourney, signIn, supabaseConfigured } from "./harness";

/**
 * Schema contract.
 *
 * These tests exist because the app and the database drifted apart twice without
 * anyone noticing: `tasks.due_date` was queried by the Dashboard but never added
 * to the schema, so every signed-in family's task list failed with
 * "column tasks.due_date does not exist".
 *
 * Selecting the exact column list each hook uses turns that class of bug into a
 * test failure instead of a runtime error a user discovers.
 */
const suite = supabaseConfigured ? describe : describe.skip;

suite("schema contract — columns the app actually queries", () => {
  let family: SupabaseClient;
  let journeyId: string;

  // Own our data rather than borrowing whichever journey happens to exist —
  // shared fixtures make tests order-dependent and intermittently flaky.
  beforeAll(async () => {
    family = await signIn("family");
    journeyId = (await createJourney(family, "Schema Contract Subject")).id;
  });

  afterAll(async () => {
    if (family && journeyId) await deleteJourney(family, journeyId);
    await family?.auth.signOut();
  });

  /** A select of zero rows still validates every column name. */
  async function selectable(table: string, columns: string) {
    const { error } = await family.from(table).select(columns).limit(1);
    return error?.message ?? null;
  }

  it.each([
    ["journeys", "id,owner_id,deceased_name,deceased_id_number,date_of_birth,province,date_of_death,relationship,status,created_at"],
    ["journey_stages", "id,journey_id,position,title,owner,description,duration,next_step,documents,status,completed_at"],
    ["tasks", "id,journey_id,stage_id,label,done,due_date,created_at"],
    // The full DocumentRow contract. This list is what the app and the AI
    // actually read; category/status/mime_type/size_bytes were missing for real
    // documents until the estate-foundation migration, and this row is the guard
    // that would have failed loudly instead of silently dropping data.
    ["documents", "id,journey_id,stage_id,name,category,status,storage_path,mime_type,size_bytes,uploaded_by,verified_by,verified_at,created_at"],
    ["family_members", "id,journey_id,user_id,full_name,email,role,created_at"],
    ["submissions", "id,journey_id,org_id,stage_id,reference,title,status,subject_name,subject_id_number,subject_province,date_of_death,officer_note,decided_by,decided_at,created_at,updated_at"],
    ["submission_documents", "id,submission_id,document_id,name,created_at"],
    ["events", "id,journey_id,submission_id,actor_id,actor_label,kind,message,created_at"],
    ["organizations", "id,kind,name,province,reference_prefix"],
    ["org_members", "id,org_id,user_id,full_name,is_admin"],
    ["death_event", "id,journey_id,place_of_death,province,date_of_death,reported_by,reporting_channel,funeral_undertaker,notification_status,certificate_status,certificate_document_id,has_will,has_known_assets,created_at,updated_at"],
    ["estate", "id,journey_id,estate_reference,estimated_value,will_status,marital_status,marital_regime,master_office_id,estate_status,reported_at,appointed_at,created_at,updated_at"],
  ])("every column the app selects from %s exists", async (table, columns) => {
    expect(await selectable(table, columns), `${table} is missing a column`).toBeNull();
  });

  it("accepts a task insert with a due date", async () => {
    const { data, error } = await family
      .from("tasks")
      .insert({ journey_id: journeyId, label: "Schema contract probe", done: false, due_date: "2026-09-01" })
      .select("id,due_date")
      .single();

    expect(error).toBeNull();
    expect(data!.due_date).toBe("2026-09-01");

    await family.from("tasks").delete().eq("id", data!.id);
  });
});
