"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Turnstile from "@/components/Turnstile";

interface VoteButtonProps {
  roundId: string;
  contestantId: string;
  voteCost: number;
  powerVoteCost: number;
  isAuthenticated: boolean;
  disabled?: boolean;
  disabledReason?: string;
}

export default function VoteButton({
  roundId,
  contestantId,
  voteCost,
  powerVoteCost,
  isAuthenticated,
  disabled,
  disabledReason,
}: VoteButtonProps) {
  const router = useRouter();
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [pending, setPending] = useState<"standard" | "power" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function vote(voteType: "standard" | "power") {
    if (!isAuthenticated) {
      router.push(`/login?next=${window.location.pathname}`);
      return;
    }

    setPending(voteType);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch("/api/votes/cast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          round_id: roundId,
          contestant_id: contestantId,
          vote_type: voteType,
          turnstile_token: turnstileToken,
        }),
      });
      const body = await res.json();

      if (!res.ok) {
        setError(body.error || "Something went wrong.");
      } else {
        setSuccess(voteType === "power" ? "Power vote cast! 🔥" : "Vote cast!");
        router.refresh();
      }
    } catch {
      setError("Network error — please try again.");
    } finally {
      setPending(null);
    }
  }

  if (disabled) {
    return <p className="text-sm text-neutral-500">{disabledReason ?? "Voting closed"}</p>;
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => vote("standard")}
          disabled={pending !== null}
          className="btn-primary text-sm"
        >
          {pending === "standard" ? "Voting…" : `Vote — ${voteCost}c`}
        </button>
        <button
          onClick={() => vote("power")}
          disabled={pending !== null}
          className="btn-secondary text-sm"
          title="Power votes count for more — a MrBeast-style boost"
        >
          {pending === "power" ? "Voting…" : `⚡ Power Vote — ${powerVoteCost}c`}
        </button>
      </div>

      {isAuthenticated && <Turnstile onVerify={setTurnstileToken} />}

      {error && <p className="text-sm text-red-400">{error}</p>}
      {success && <p className="text-sm text-emerald-400">{success}</p>}
    </div>
  );
}
