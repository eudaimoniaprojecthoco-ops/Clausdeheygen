"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { SIGNUP_BONUS_CREDITS } from "@/lib/constants";

export default function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    const supabase = createClient();

    if (mode === "signup") {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=${next}` },
      });
      setLoading(false);
      if (error) return setError(error.message);
      // A DB trigger (handle_new_user) grants the 50 free credits the
      // instant auth.users gets the row — no separate "award credits" call
      // needed here, and it can't be skipped by closing the tab.
      setMessage(
        "Check your email to confirm your account. Your 50 free voting credits are already waiting."
      );
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setLoading(false);
      if (error) return setError(error.message);
      router.push(next);
      router.refresh();
    }
  }

  async function handleOAuth(provider: "google" | "apple") {
    setError(null);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${window.location.origin}/auth/callback?next=${next}` },
    });
    if (error) setError(error.message);
  }

  return (
    <div className="mx-auto w-full max-w-sm">
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-bold text-white">
          {mode === "signup" ? "Enter the Arena" : "Welcome Back"}
        </h1>
        {mode === "signup" && (
          <p className="mt-2 text-sm text-neutral-400">
            Sign up now and get <span className="text-arena-gold font-semibold">{SIGNUP_BONUS_CREDITS} free credits</span> to
            start voting instantly.
          </p>
        )}
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3">
        <button type="button" onClick={() => handleOAuth("google")} className="btn-secondary text-sm">
          Continue with Google
        </button>
        <button type="button" onClick={() => handleOAuth("apple")} className="btn-secondary text-sm">
          Continue with Apple
        </button>
      </div>

      <div className="mb-4 flex items-center gap-3 text-xs text-neutral-500">
        <div className="h-px flex-1 bg-white/10" />
        or
        <div className="h-px flex-1 bg-white/10" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <input
          type="email"
          required
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="input"
          autoComplete="email"
        />
        <input
          type="password"
          required
          minLength={8}
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="input"
          autoComplete={mode === "signup" ? "new-password" : "current-password"}
        />

        {error && <p className="text-sm text-red-400">{error}</p>}
        {message && <p className="text-sm text-emerald-400">{message}</p>}

        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? "Please wait…" : mode === "signup" ? "Create account" : "Log in"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-neutral-500">
        {mode === "signup" ? (
          <>
            Already have an account?{" "}
            <a href="/login" className="text-arena-gold hover:underline">
              Log in
            </a>
          </>
        ) : (
          <>
            New here?{" "}
            <a href="/signup" className="text-arena-gold hover:underline">
              Create a free account
            </a>
          </>
        )}
      </p>
    </div>
  );
}
