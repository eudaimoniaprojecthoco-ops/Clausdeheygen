import { createClient } from "@/lib/supabase/server";
import LeaderboardTable from "@/components/LeaderboardTable";
import type { LeaderboardRow } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function LeaderboardPage() {
  const supabase = await createClient();

  const { data: competition } = await supabase
    .from("competitions")
    .select("id, name")
    .eq("status", "active")
    .order("starts_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data: round } = competition
    ? await supabase
        .from("rounds")
        .select("id, name, phase")
        .eq("competition_id", competition.id)
        .eq("status", "active")
        .order("sort_order", { ascending: false })
        .limit(1)
        .maybeSingle()
    : { data: null };

  const { data: rows } = round
    ? await supabase.rpc("get_round_leaderboard", { p_round_id: round.id })
    : { data: [] as LeaderboardRow[] };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold text-white">Global Leaderboard</h1>
      <p className="mt-2 text-neutral-400">
        {competition && round
          ? `${competition.name} — ${round.name}`
          : "No active round right now — check back soon."}
      </p>

      <div className="mt-8">
        {round && <LeaderboardTable roundId={round.id} initialRows={(rows as LeaderboardRow[]) ?? []} />}
      </div>
    </div>
  );
}
