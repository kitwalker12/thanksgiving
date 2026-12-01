import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { applyAction, type PotluckAction } from "./actions";
import type { Result } from "./rules";
import { starterPotluck } from "./seed";
import type { Potluck } from "./types";

const ROW_ID = "main";
const fields = z.record(z.string(), z.unknown());

const actionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("updateEvent"), input: fields }),
  z.object({ type: z.literal("addHostItem"), input: fields }),
  z.object({ type: z.literal("addGuestItem"), input: fields }),
  z.object({ type: z.literal("updateItem"), itemId: z.string().max(100), input: fields }),
  z.object({ type: z.literal("deleteItem"), itemId: z.string().max(100) }),
  z.object({ type: z.literal("claimItem"), itemId: z.string().max(100), input: fields }),
  z.object({
    type: z.literal("releaseClaim"),
    claimId: z.string().max(100),
    by: z.union([z.object({ host: z.literal(true) }), z.object({ guestName: z.string().max(200) })]),
  }),
]);

type Saved = { potluck: Potluck; version: number };

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

async function readSaved(): Promise<Saved> {
  const db = await admin();
  const { data, error } = await db.from("potluck_state").select("data, version").eq("id", ROW_ID).maybeSingle();
  if (error) throw new Error(`Couldn't load the potluck: ${error.message}`);
  // Nothing saved yet: start from the starter list (version 0 means "not stored").
  if (!data) return { potluck: starterPotluck(), version: 0 };
  return { potluck: data.data as unknown as Potluck, version: data.version };
}

/** Writes only if nobody else saved in between; returns false when it lost the race. */
async function writeSaved(next: Potluck, expectedVersion: number): Promise<boolean> {
  const db = await admin();
  const json = next as unknown as never;
  if (expectedVersion === 0) {
    const { error } = await db.from("potluck_state").insert({ id: ROW_ID, data: json, version: 1 });
    if (!error) return true;
    if (error.code === "23505") return false;
    throw new Error(`Couldn't save the potluck: ${error.message}`);
  }
  const { data, error } = await db
    .from("potluck_state")
    .update({ data: json, version: expectedVersion + 1, updated_at: new Date().toISOString() })
    .eq("id", ROW_ID)
    .eq("version", expectedVersion)
    .select("id");
  if (error) throw new Error(`Couldn't save the potluck: ${error.message}`);
  return (data?.length ?? 0) > 0;
}

export const getPotluck = createServerFn({ method: "GET" }).handler(async (): Promise<Potluck> => {
  return (await readSaved()).potluck;
});

export const applyPotluckAction = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => actionSchema.parse(input) as PotluckAction)
  .handler(async ({ data: action }): Promise<Result> => {
    // Re-apply the rule to the latest saved potluck, retrying if someone saved at the same moment.
    for (let attempt = 0; attempt < 5; attempt++) {
      const saved = await readSaved();
      const result = applyAction(saved.potluck, action);
      if (!result.ok) return result;
      if (await writeSaved(result.potluck, saved.version)) return result;
    }
    return { ok: false, error: "Lots of people are signing up right now. Try again in a moment." };
  });
