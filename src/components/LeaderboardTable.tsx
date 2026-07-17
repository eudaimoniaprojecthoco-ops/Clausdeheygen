"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import type { LeaderboardRow } from "@/types/database";

export default function LeaderboardTable({
  roundId,
  initialRows,
}: {
  roundId: string;
  initialRows: LeaderboardRow[];
}) {
  const [rows, setRows] = useState(initialRows);
  const [pulse, setPulse] = useState(false);

  useEffect(() => {
    const supabase = createClient();

    async function refresh() {
      const { data } = await supabase.rpc("get_round_leaderboard", { p_round_id: roundId });
      if (data) {
        setRows(data as LeaderboardRow[]);
        setPulse(true);
        setTimeout(() => setPulse(false), 600);
      }
    }

    const channel = supabase
      .channel(`leaderboard-${roundId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "round_contestants", filter: `round_id=eq.${roundId}` },
        refresh
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [roundId]);

  const maxCredits = Math.max(1, ...rows.map((r) => r.credits_total));

  return (
    <div className="card divide-y divide-white/5 overflow-hidden">
      {rows.length === 0 && (
        <p className="p-6 text-center text-neutral-500">No votes yet — be the first to back a contestant.</p>
      )}
      {rows.map((row) => (
        <Link
          key={row.contestant_id}
          href={`/contestants/${row.contestant_id}`}
          className={`flex items-center gap-4 p-4 transition hover:bg-white/5 ${pulse ? "animate-countup" : ""}`}
        >
          <span
            className={`w-8 shrink-0 text-center font-display text-xl font-bold ${
              row.rank === 1 ? "text-arena-gold" : row.rank <= 3 ? "text-arena-ember" : "text-neutral-500"
            }`}
          >
            {row.rank}
          </span>

          {row.photo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={row.photo_url} alt={row.name} className="h-12 w-12 rounded-full object-cover" />
          ) : (
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-arena-blood/40 font-bold">
              {row.name[0]}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold text-white">{row.name}</p>
            <p className="text-xs text-neutral-500">{row.country}</p>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-arena-ember to-arena-gold transition-all duration-500"
                style={{ width: `${(row.credits_total / maxCredits) * 100}%` }}
              />
            </div>
          </div>

          <div className="shrink-0 text-right">
            <p className="font-display text-lg font-bold text-white">{row.credits_total.toLocaleString()}</p>
            <p className="text-xs text-neutral-500">{row.votes_count.toLocaleString()} votes</p>
          </div>
        </Link>
      ))}
    </div>
  );
}
