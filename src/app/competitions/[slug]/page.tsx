import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import ContestantCard from "@/components/ContestantCard";
import LeaderboardTable from "@/components/LeaderboardTable";
import type { Contestant, LeaderboardRow } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function CompetitionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: competition } = await supabase.from("competitions").select("*").eq("slug", slug).maybeSingle();
  if (!competition) notFound();

  const { data: rounds } = await supabase
    .from("rounds")
    .select("id, name, phase, status")
    .eq("competition_id", competition.id)
    .order("sort_order");

  const activeRound = rounds?.find((r) => r.status === "active") ?? rounds?.[0] ?? null;

  const { data: contestants } = await supabase
    .from("contestants")
    .select("*")
    .eq("competition_id", competition.id)
    .in("status", ["approved", "active"])
    .order("created_at", { ascending: false });

  const { data: leaderboardRows } = activeRound
    ? await supabase.rpc("get_round_leaderboard", { p_round_id: activeRound.id })
    : { data: [] as LeaderboardRow[] };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <header className="mb-10 text-center">
        <p className="text-sm uppercase tracking-[0.3em] text-arena-ember">{competition.status}</p>
        <h1 className="mt-2 text-4xl font-bold text-white">{competition.name}</h1>
        {competition.description && <p className="mx-auto mt-3 max-w-2xl text-neutral-400">{competition.description}</p>}
      </header>

      <div className="mb-10 flex flex-wrap justify-center gap-2">
        {rounds?.map((r) => (
          <span
            key={r.id}
            className={`rounded-full px-4 py-1.5 text-sm font-medium ${
              r.id === activeRound?.id
                ? "bg-arena-ember text-white shadow-ember"
                : "border border-white/10 text-neutral-400"
            }`}
          >
            {r.name}
          </span>
        ))}
      </div>

      {activeRound && (
        <section className="mb-14">
          <h2 className="mb-4 text-xl font-bold text-white">Live Leaderboard — {activeRound.name}</h2>
          <div className="mx-auto max-w-2xl">
            <LeaderboardTable roundId={activeRound.id} initialRows={(leaderboardRows as LeaderboardRow[]) ?? []} />
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-6 text-xl font-bold text-white">Contestants</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {(contestants as Contestant[] | null)?.map((c) => <ContestantCard key={c.id} contestant={c} />)}
        </div>
      </section>
    </div>
  );
}
