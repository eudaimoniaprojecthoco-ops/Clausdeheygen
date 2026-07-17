import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import VoteButton from "@/components/VoteButton";

export const dynamic = "force-dynamic";

export default async function ContestantPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: contestant } = await supabase.from("contestants").select("*").eq("id", id).maybeSingle();
  if (!contestant) notFound();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: activeRound } = await supabase
    .from("rounds")
    .select("id, name, vote_cost, power_vote_multiplier")
    .eq("competition_id", contestant.competition_id)
    .eq("status", "active")
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  const isOwnEntry = user && contestant.user_id === user.id;

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <div className="grid gap-8 md:grid-cols-2">
        <div className="card overflow-hidden">
          {contestant.video_url ? (
            <video controls className="aspect-video w-full bg-black" src={contestant.video_url} poster={contestant.photo_url ?? undefined} />
          ) : contestant.photo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={contestant.photo_url} alt={contestant.name} className="aspect-video w-full object-cover" />
          ) : (
            <div className="flex aspect-video items-center justify-center text-6xl font-display text-white/20">
              {contestant.name[0]}
            </div>
          )}
        </div>

        <div>
          <p className="text-sm uppercase tracking-[0.3em] text-arena-gold">{contestant.country}</p>
          <h1 className="mt-1 text-3xl font-bold text-white">{contestant.name}</h1>

          {contestant.talent_description && (
            <p className="mt-4 text-neutral-300">
              <span className="font-semibold text-white">Talent: </span>
              {contestant.talent_description}
            </p>
          )}
          {contestant.bio && <p className="mt-4 text-neutral-400">{contestant.bio}</p>}

          <div className="mt-8">
            {activeRound ? (
              <VoteButton
                roundId={activeRound.id}
                contestantId={contestant.id}
                voteCost={activeRound.vote_cost}
                powerVoteCost={activeRound.vote_cost * activeRound.power_vote_multiplier}
                isAuthenticated={Boolean(user)}
                disabled={Boolean(isOwnEntry)}
                disabledReason={isOwnEntry ? "You can't vote for yourself." : undefined}
              />
            ) : (
              <p className="text-sm text-neutral-500">No active round is open for voting right now.</p>
            )}
          </div>

          <div className="mt-8 flex gap-3 text-sm text-neutral-400">
            <span>Share:</span>
            <a
              href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(
                `Vote for ${contestant.name} in Arena of Talent!`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white"
            >
              X / Twitter
            </a>
            <a
              href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
                `https://arenaoftalent.example/contestants/${contestant.id}`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white"
            >
              Facebook
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
