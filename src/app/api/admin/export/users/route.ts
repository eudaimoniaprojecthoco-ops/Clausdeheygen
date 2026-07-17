import { NextResponse } from "next/server";
import { requireAdmin, csvResponse } from "@/lib/adminGuard";

export async function GET() {
  const { supabase, isAdmin } = await requireAdmin();
  if (!isAdmin) return NextResponse.json({ error: "Admin access required" }, { status: 403 });

  const { data: profiles, error } = await supabase
    .from("profiles")
    .select("id, display_name, country, role, created_at, wallets(balance)")
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const rows = (profiles ?? []).map((p) => ({
    id: p.id,
    display_name: p.display_name,
    country: p.country,
    role: p.role,
    balance: (p as unknown as { wallets: { balance: number }[] }).wallets?.[0]?.balance ?? 0,
    created_at: p.created_at,
  }));

  return csvResponse("users.csv", rows);
}
