import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import CreditBalanceBadge from "@/components/CreditBalanceBadge";

export default async function Navbar() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let balance: number | null = null;
  let isAdmin = false;

  if (user) {
    const [{ data: wallet }, { data: profile }] = await Promise.all([
      supabase.from("wallets").select("balance").eq("user_id", user.id).single(),
      supabase.from("profiles").select("role").eq("id", user.id).single(),
    ]);
    balance = wallet?.balance ?? 0;
    isAdmin = profile?.role === "admin";
  }

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-black/60 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/" className="font-display text-xl font-bold text-arena-gold">
          ARENA <span className="text-arena-ember">OF TALENT</span>
        </Link>

        <div className="hidden items-center gap-6 text-sm font-medium text-neutral-300 md:flex">
          <Link href="/competitions/season-1" className="hover:text-white">
            Competition
          </Link>
          <Link href="/leaderboard" className="hover:text-white">
            Leaderboard
          </Link>
          <Link href="/contestants/new" className="hover:text-white">
            Enter Competition
          </Link>
          <Link href="/rules" className="hover:text-white">
            Rules
          </Link>
          {isAdmin && (
            <Link href="/admin" className="text-arena-gold hover:text-white">
              Admin
            </Link>
          )}
        </div>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <CreditBalanceBadge initialBalance={balance ?? 0} />
              <Link href="/wallet" className="btn-secondary text-sm">
                Wallet
              </Link>
              <form action="/auth/signout" method="post">
                <button className="text-sm text-neutral-400 hover:text-white">Sign out</button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="text-sm text-neutral-300 hover:text-white">
                Log in
              </Link>
              <Link href="/signup" className="btn-primary text-sm">
                Join Free
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
