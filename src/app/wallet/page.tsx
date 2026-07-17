import { createClient } from "@/lib/supabase/server";
import BuyCreditsButton from "@/components/BuyCreditsButton";
import type { CreditPackage, Purchase, WalletTransaction } from "@/types/database";

export const dynamic = "force-dynamic";

const TRANSACTION_LABELS: Record<string, string> = {
  bonus: "Signup bonus",
  purchase: "Credit purchase",
  vote_spend: "Vote cast",
  refund: "Refund",
  admin_adjust: "Admin adjustment",
};

export default async function WalletPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null; // middleware redirects unauthenticated visitors to /login
  }

  const [{ data: wallet }, { data: transactions }, { data: packages }, { data: purchases }] = await Promise.all([
    supabase.from("wallets").select("balance").eq("user_id", user.id).single(),
    supabase
      .from("wallet_transactions")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase.from("credit_packages").select("*").eq("active", true).order("sort_order"),
    supabase
      .from("purchases")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  return (
    <div className="mx-auto max-w-4xl space-y-12 px-4 py-12">
      <section>
        <h1 className="text-3xl font-bold text-white">Your Wallet</h1>
        <p className="mt-2 text-5xl font-display font-bold text-arena-gold">
          {(wallet?.balance ?? 0).toLocaleString()} <span className="text-lg text-neutral-400">credits</span>
        </p>
      </section>

      <section>
        <h2 className="mb-4 text-xl font-semibold text-white">Buy more credits</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
          {((packages as CreditPackage[]) ?? []).map((pkg) => (
            <div key={pkg.id} className="card flex flex-col gap-3 p-4 text-center">
              <p className="font-display text-2xl font-bold text-white">{pkg.credits}</p>
              <p className="text-xs text-neutral-500">{pkg.name}</p>
              <p className="text-lg font-semibold text-arena-gold">${(pkg.price_cents / 100).toFixed(2)}</p>
              <BuyCreditsButton packageId={pkg.id} label="Buy" />
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-xl font-semibold text-white">Purchase history</h2>
        {((purchases as Purchase[]) ?? []).length === 0 ? (
          <p className="text-sm text-neutral-500">No purchases yet.</p>
        ) : (
          <div className="card overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-neutral-500">
                <tr>
                  <th className="p-3">Date</th>
                  <th className="p-3">Credits</th>
                  <th className="p-3">Amount</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {(purchases as Purchase[]).map((p) => (
                  <tr key={p.id} className="border-t border-white/5">
                    <td className="p-3">{new Date(p.created_at).toLocaleDateString()}</td>
                    <td className="p-3">{p.credits_awarded}</td>
                    <td className="p-3">${(p.amount_cents / 100).toFixed(2)}</td>
                    <td className="p-3 capitalize">{p.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-4 text-xl font-semibold text-white">Transaction history</h2>
        <div className="card divide-y divide-white/5">
          {((transactions as WalletTransaction[]) ?? []).map((t) => (
            <div key={t.id} className="flex items-center justify-between p-3 text-sm">
              <div>
                <p className="text-white">{TRANSACTION_LABELS[t.type] ?? t.type}</p>
                <p className="text-xs text-neutral-500">{new Date(t.created_at).toLocaleString()}</p>
              </div>
              <p className={t.amount >= 0 ? "font-semibold text-emerald-400" : "font-semibold text-red-400"}>
                {t.amount >= 0 ? "+" : ""}
                {t.amount}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
