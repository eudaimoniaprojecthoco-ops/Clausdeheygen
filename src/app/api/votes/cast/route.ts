import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const ERROR_MESSAGES: Record<string, { status: number; message: string }> = {
  not_authenticated: { status: 401, message: "Please log in to vote." },
  round_not_found: { status: 404, message: "That round doesn't exist." },
  round_not_active: { status: 409, message: "Voting isn't open for this round right now." },
  contestant_not_found: { status: 404, message: "That contestant doesn't exist." },
  contestant_not_votable: { status: 409, message: "This contestant isn't eligible for votes right now." },
  contestant_not_in_round: { status: 409, message: "This contestant isn't in that round." },
  self_voting_forbidden: { status: 403, message: "You can't vote for yourself." },
  rate_limited_hourly: { status: 429, message: "You've hit the hourly vote limit. Try again soon." },
  rate_limited_daily: { status: 429, message: "You've hit the daily vote limit. Come back tomorrow." },
  wallet_not_found: { status: 404, message: "No wallet found for your account." },
  insufficient_credits: { status: 402, message: "Not enough credits — top up your balance to keep voting." },
};

async function verifyTurnstile(token: string | undefined, ip: string) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true; // not configured (e.g. local dev) — skip verification

  if (!token) return false;

  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ secret, response: token, remoteip: ip }),
  });
  const data = await res.json();
  return data.success === true;
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body?.round_id || !body?.contestant_id) {
    return NextResponse.json({ error: "round_id and contestant_id are required" }, { status: 400 });
  }

  const forwardedFor = request.headers.get("x-forwarded-for");
  const ip = forwardedFor?.split(",")[0]?.trim() || "0.0.0.0";
  const userAgent = request.headers.get("user-agent") || "";

  const captchaOk = await verifyTurnstile(body.turnstile_token, ip);
  if (!captchaOk) {
    return NextResponse.json({ error: "CAPTCHA verification failed. Please try again." }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Please log in to vote." }, { status: 401 });
  }

  const { data, error } = await supabase.rpc("cast_vote", {
    p_round_id: body.round_id,
    p_contestant_id: body.contestant_id,
    p_vote_type: body.vote_type === "power" ? "power" : "standard",
    p_ip_address: ip,
    p_user_agent: userAgent,
  });

  if (error) {
    const mapped = ERROR_MESSAGES[error.message] ?? { status: 400, message: error.message };
    return NextResponse.json({ error: mapped.message }, { status: mapped.status });
  }

  return NextResponse.json({ data });
}
