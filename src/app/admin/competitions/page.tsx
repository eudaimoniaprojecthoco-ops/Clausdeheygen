import { createClient } from "@/lib/supabase/server";
import { createCompetition } from "@/app/admin/actions";
import type { Competition } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminCompetitionsPage() {
  const supabase = await createClient();
  const { data: competitions } = await supabase.from("competitions").select("*").order("created_at", { ascending: false });

  return (
    <div className="space-y-10">
      <div>
        <h1 className="mb-6 text-2xl font-bold text-white">Competitions</h1>
        <div className="card divide-y divide-white/5">
          {((competitions as Competition[]) ?? []).map((c) => (
            <div key={c.id} className="p-4">
              <p className="font-semibold text-white">{c.name}</p>
              <p className="text-xs text-neutral-500">/{c.slug} — {c.status}</p>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h2 className="mb-4 text-lg font-semibold text-white">Create Competition</h2>
        <form action={createCompetition} className="card grid max-w-lg gap-3 p-4">
          <input name="name" required placeholder="Name (e.g. Arena of Talent: Season 2)" className="input" />
          <input name="slug" required placeholder="URL slug (e.g. season-2)" className="input" />
          <textarea name="description" placeholder="Description" className="input min-h-20" />
          <button type="submit" className="btn-primary">
            Create Competition
          </button>
        </form>
      </div>
    </div>
  );
}
