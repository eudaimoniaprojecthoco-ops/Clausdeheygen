import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import ContestantCard from "@/components/ContestantCard";
import LeaderboardTable from "@/components/LeaderboardTable";
import type { Contestant, LeaderboardRow } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const supabase = await createClient();

  const { data: competition } = await supabase
    .from("competitions")
    .select("*")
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

  const { data: spotlights } = competition
    ? await supabase
        .from("contestants")
        .select("*")
        .eq("competition_id", competition.id)
        .in("status", ["approved", "active"])
        .limit(8)
    : { data: [] };

  const { data: leaderboardRows } = round
    ? await supabase.rpc("get_round_leaderboard", { p_round_id: round.id })
    : { data: [] as LeaderboardRow[] };

  const topFive = ((leaderboardRows as LeaderboardRow[]) ?? []).slice(0, 5);

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-white/10">
        {competition?.trailer_url && (
          <video
            className="absolute inset-0 h-full w-full object-cover opacity-30"
            src={competition.trailer_url}
            autoPlay
            muted
            loop
            playsInline
          />
        )}
        <div className="relative mx-auto max-w-5xl px-4 py-24 text-center">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[0.3em] text-arena-ember">
            {competition ? competition.name : "Coming Soon"}
          </p>
          <h1 className="text-4xl font-bold leading-tight text-white sm:text-6xl">
            One Arena. <span className="text-arena-gold">Every Vote</span> Decides Who Survives.
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-neutral-300">
            Singers, dancers, daredevils and wildcards battle through Qualifiers, Heats, Semi-Finals and Finals.
            You hold the credits. You control the eliminations. Winner takes it all.
          </p>
          <div className="mt-8 flex justify-center gap-4">
            <Link href="/signup" className="btn-primary">
              Join Free — Get 50 Credits
            </Link>
            <Link href="/leaderboard" className="btn-secondary">
              View Leaderboard
            </Link>
          </div>
        </div>
      </section>

      {/* Spotlights */}
      {spotlights && spotlights.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="mb-6 text-2xl font-bold text-white">Contestant Spotlights</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {(spotlights as Contestant[]).map((c) => (
              <ContestantCard key={c.id} contestant={c} />
            ))}
          </div>
        </section>
      )}

      {/* Leaderboard preview */}
      {round && (
        <section className="mx-auto max-w-3xl px-4 pb-20">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-2xl font-bold text-white">Top of the Leaderboard — {round.name}</h2>
            <Link href="/leaderboard" className="text-sm text-arena-gold hover:underline">
              Full leaderboard →
            </Link>
          </div>
          <LeaderboardTable roundId={round.id} initialRows={topFive} />
        </section>
      )}
    </div>
  );
}
