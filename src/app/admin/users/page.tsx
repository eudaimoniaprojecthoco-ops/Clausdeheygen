import { createClient } from "@/lib/supabase/server";
import { adjustUserCredits } from "@/app/admin/actions";

export const dynamic = "force-dynamic";

interface UserRow {
  id: string;
  display_name: string | null;
  country: string | null;
  role: string;
  wallets: { balance: number }[] | null;
}

export default async function AdminUsersPage() {
  const supabase = await createClient();
  const { data: users } = await supabase
    .from("profiles")
    .select("id, display_name, country, role, wallets(balance)")
    .order("created_at", { ascending: false })
    .limit(100);

  async function adjustCredits(formData: FormData) {
    "use server";
    const userId = String(formData.get("user_id"));
    const amount = Number(formData.get("amount"));
    const reason = String(formData.get("reason") ?? "");
    await adjustUserCredits(userId, amount, reason);
  }

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold text-white">Users & Credits</h1>
      <div className="card divide-y divide-white/5">
        {((users as unknown as UserRow[]) ?? []).map((u) => (
          <div key={u.id} className="flex flex-wrap items-center justify-between gap-4 p-4">
            <div>
              <p className="font-semibold text-white">
                {u.display_name ?? "Anonymous"} <span className="text-xs text-neutral-500">{u.role}</span>
              </p>
              <p className="text-xs text-neutral-500">{u.country ?? "Unknown"}</p>
              <p className="text-sm text-arena-gold">{u.wallets?.[0]?.balance ?? 0} credits</p>
            </div>
            <form action={adjustCredits} className="flex items-center gap-2">
              <input type="hidden" name="user_id" value={u.id} />
              <input
                type="number"
                name="amount"
                placeholder="+/- credits"
                required
                className="input w-32 text-sm"
              />
              <input type="text" name="reason" placeholder="Reason" className="input w-40 text-sm" />
              <button type="submit" className="btn-secondary text-xs">
                Apply
              </button>
            </form>
          </div>
        ))}
      </div>
    </div>
  );
}
