"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function CreditBalanceBadge({ initialBalance }: { initialBalance: number }) {
  const [balance, setBalance] = useState(initialBalance);

  useEffect(() => {
    const supabase = createClient();
    let channel: ReturnType<typeof supabase.channel> | null = null;
    let cancelled = false;

    supabase.auth.getUser().then(({ data }) => {
      const userId = data.user?.id;
      if (!userId || cancelled) return;

      channel = supabase
        .channel(`wallet-${userId}`)
        .on(
          "postgres_changes",
          { event: "UPDATE", schema: "public", table: "wallets", filter: `user_id=eq.${userId}` },
          (payload) => setBalance((payload.new as { balance: number }).balance)
        )
        .subscribe();
    });

    return () => {
      cancelled = true;
      if (channel) supabase.removeChannel(channel);
    };
  }, []);

  return (
    <span className="flex items-center gap-1.5 rounded-full border border-arena-gold/30 bg-arena-gold/10 px-3 py-1 text-sm font-semibold text-arena-gold">
      <span aria-hidden>🔥</span>
      {balance.toLocaleString()} credits
    </span>
  );
}
