import { createClient } from "@/lib/supabase/server";
import { setRoundStatus, createRound } from "@/app/admin/actions";
import type { Round, Competition } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminRoundsPage() {
  const supabase = await createClient();
  const [{ data: rounds }, { data: competitions }] = await Promise.all([
    supabase.from("rounds").select("*").order("sort_order"),
    supabase.from("competitions").select("id, name").order("created_at", { ascending: false }),
  ]);

  return (
    <div className="space-y-10">
      <div>
        <h1 className="mb-6 text-2xl font-bold text-white">Rounds</h1>
        <div className="card divide-y divide-white/5">
          {((rounds as Round[]) ?? []).map((r) => (
            <div key={r.id} className="flex items-center justify-between gap-4 p-4">
              <div>
                <p className="font-semibold text-white">
                  {r.name} <span className="text-xs uppercase text-neutral-500">({r.phase})</span>
                </p>
                <p className="text-xs text-neutral-500">
                  Vote cost {r.vote_cost}c · Power vote {r.vote_cost * r.power_vote_multiplier}c · Status {r.status}
                </p>
              </div>
              <div className="flex gap-2">
                <form action={setRoundStatus.bind(null, r.id, "active")}>
                  <button className="btn-secondary text-xs">Set Active</button>
                </form>
                <form action={setRoundStatus.bind(null, r.id, "completed")}>
                  <button className="btn-secondary text-xs">Close / Eliminate</button>
                </form>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h2 className="mb-4 text-lg font-semibold text-white">Create Round</h2>
        <form action={createRound} className="card grid max-w-lg gap-3 p-4">
          <select name="competition_id" required className="input">
            {((competitions as Pick<Competition, "id" | "name">[]) ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <input name="name" required placeholder="Round name (e.g. Semi-Finals)" className="input" />
          <select name="phase" required className="input">
            <option value="qualifiers">Qualifiers</option>
            <option value="heats">Heats</option>
            <option value="semifinals">Semi-Finals</option>
            <option value="finals">Finals</option>
            <option value="bonus">Bonus / Twist Round</option>
          </select>
          <input name="vote_cost" type="number" min={1} defaultValue={1} className="input" placeholder="Vote cost (credits)" />
          <input
            name="power_vote_multiplier"
            type="number"
            min={1}
            defaultValue={5}
            className="input"
            placeholder="Power vote multiplier"
          />
          <button type="submit" className="btn-primary">
            Create Round
          </button>
        </form>
      </div>
    </div>
  );
}
