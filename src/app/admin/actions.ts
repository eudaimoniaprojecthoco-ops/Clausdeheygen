"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function setContestantStatus(contestantId: string, status: "approved" | "rejected" | "eliminated" | "active" | "winner") {
  const supabase = await createClient();
  const { error } = await supabase.from("contestants").update({ status }).eq("id", contestantId);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/contestants");
  revalidatePath("/");
}

export async function setRoundStatus(roundId: string, status: "upcoming" | "active" | "completed") {
  const supabase = await createClient();
  const { error } = await supabase.from("rounds").update({ status }).eq("id", roundId);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/rounds");
  revalidatePath("/");
}

export async function adjustUserCredits(userId: string, amount: number, reason: string) {
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_adjust_credits", {
    p_user_id: userId,
    p_amount: amount,
    p_reason: reason,
  });
  if (error) throw new Error(error.message);
  revalidatePath("/admin/users");
}

export async function createCompetition(formData: FormData) {
  const supabase = await createClient();
  const name = String(formData.get("name") ?? "");
  const slug = String(formData.get("slug") ?? "");
  const description = String(formData.get("description") ?? "");

  const { error } = await supabase.from("competitions").insert({ name, slug, description, status: "upcoming" });
  if (error) throw new Error(error.message);
  revalidatePath("/admin/competitions");
}

export async function createRound(formData: FormData) {
  const supabase = await createClient();
  const competition_id = String(formData.get("competition_id") ?? "");
  const name = String(formData.get("name") ?? "");
  const phase = String(formData.get("phase") ?? "qualifiers");
  const vote_cost = Number(formData.get("vote_cost") ?? 1);
  const power_vote_multiplier = Number(formData.get("power_vote_multiplier") ?? 5);

  const { error } = await supabase.from("rounds").insert({
    competition_id,
    name,
    phase,
    vote_cost,
    power_vote_multiplier,
    status: "upcoming",
  });
  if (error) throw new Error(error.message);
  revalidatePath("/admin/rounds");
}
