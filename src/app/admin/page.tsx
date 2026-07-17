import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface AdminSummary {
  total_signups: number;
  total_revenue_cents: number;
  total_votes_cast: number;
  total_credits_spent: number;
  pending_contestants: number;
}

interface TopVoter {
  voter_id: string;
  display_name: string | null;
  country: string | null;
  total_credits_spent: number;
  total_votes: number;
}

interface GeoRow {
  country: string;
  signups: number;
}

export default async function AdminOverviewPage() {
  const supabase = await createClient();

  const [{ data: summary }, { data: topVoters }, { data: geo }] = await Promise.all([
    supabase.rpc("get_admin_summary"),
    supabase.rpc("get_top_voters", { p_limit: 10 }),
    supabase.rpc("get_geo_distribution"),
  ]);

  const s = summary as AdminSummary | null;

  return (
    <div className="space-y-10">
      <h1 className="text-2xl font-bold text-white">Overview</h1>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        <Stat label="Signups" value={s?.total_signups ?? 0} />
        <Stat label="Revenue" value={`$${((s?.total_revenue_cents ?? 0) / 100).toFixed(2)}`} />
        <Stat label="Votes cast" value={s?.total_votes_cast ?? 0} />
        <Stat label="Credits spent" value={s?.total_credits_spent ?? 0} />
        <Stat label="Pending entries" value={s?.pending_contestants ?? 0} />
      </div>

      <div className="flex gap-3">
        <a href="/api/admin/export/users" className="btn-secondary text-sm">
          Export users CSV
        </a>
        <a href="/api/admin/export/purchases" className="btn-secondary text-sm">
          Export purchases CSV
        </a>
      </div>

      <section>
        <h2 className="mb-3 text-lg font-semibold text-white">Top Voters</h2>
        <div className="card divide-y divide-white/5">
          {((topVoters as TopVoter[]) ?? []).map((v) => (
            <div key={v.voter_id} className="flex items-center justify-between p-3 text-sm">
              <div>
                <p className="text-white">{v.display_name ?? "Anonymous"}</p>
                <p className="text-xs text-neutral-500">{v.country ?? "Unknown"}</p>
              </div>
              <div className="text-right">
                <p className="font-semibold text-arena-gold">{v.total_credits_spent} credits</p>
                <p className="text-xs text-neutral-500">{v.total_votes} votes</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold text-white">Geographic Distribution</h2>
        <div className="card divide-y divide-white/5">
          {((geo as GeoRow[]) ?? []).map((g) => (
            <div key={g.country} className="flex items-center justify-between p-3 text-sm">
              <span className="text-neutral-300">{g.country}</span>
              <span className="font-semibold text-white">{g.signups}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="card p-4">
      <p className="text-xs uppercase tracking-wide text-neutral-500">{label}</p>
      <p className="mt-1 font-display text-2xl font-bold text-white">{value}</p>
    </div>
  );
}
