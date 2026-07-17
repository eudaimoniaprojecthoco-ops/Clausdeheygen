import { createClient } from "@/lib/supabase/server";
import { setContestantStatus } from "@/app/admin/actions";
import type { Contestant } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminContestantsPage() {
  const supabase = await createClient();
  const { data: contestants } = await supabase
    .from("contestants")
    .select("*")
    .order("created_at", { ascending: false });

  const rows = (contestants as Contestant[]) ?? [];

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-white">Contestants</h1>
      <div className="card divide-y divide-white/5">
        {rows.map((c) => (
          <div key={c.id} className="flex items-center justify-between gap-4 p-4">
            <div className="min-w-0">
              <p className="font-semibold text-white">
                {c.name} <span className="text-xs text-neutral-500">— {c.country}</span>
              </p>
              <p className="truncate text-sm text-neutral-400">{c.talent_description}</p>
              <span
                className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-medium capitalize ${
                  c.status === "pending"
                    ? "bg-arena-gold/20 text-arena-gold"
                    : c.status === "rejected" || c.status === "eliminated"
                      ? "bg-red-500/20 text-red-400"
                      : "bg-emerald-500/20 text-emerald-400"
                }`}
              >
                {c.status}
              </span>
            </div>
            <div className="flex shrink-0 gap-2">
              <form action={setContestantStatus.bind(null, c.id, "approved")}>
                <button className="btn-secondary text-xs">Approve</button>
              </form>
              <form action={setContestantStatus.bind(null, c.id, "rejected")}>
                <button className="btn-secondary text-xs text-red-400">Reject</button>
              </form>
              <form action={setContestantStatus.bind(null, c.id, "eliminated")}>
                <button className="btn-secondary text-xs">Eliminate</button>
              </form>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
