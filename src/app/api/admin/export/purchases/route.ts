import { NextResponse } from "next/server";
import { requireAdmin, csvResponse } from "@/lib/adminGuard";

export async function GET() {
  const { supabase, isAdmin } = await requireAdmin();
  if (!isAdmin) return NextResponse.json({ error: "Admin access required" }, { status: 403 });

  const { data: purchases, error } = await supabase
    .from("purchases")
    .select("id, user_id, credits_awarded, amount_cents, currency, status, created_at")
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return csvResponse("purchases.csv", purchases ?? []);
}
