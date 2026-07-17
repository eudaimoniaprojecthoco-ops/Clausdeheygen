"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const MAX_PHOTO_BYTES = 8 * 1024 * 1024; // 8 MB
const MAX_VIDEO_BYTES = 300 * 1024 * 1024; // 300 MB — also enforce a per-file limit on the Storage bucket itself

export default function NewContestantPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", bio: "", country: "", talent_description: "" });
  const [photo, setPhoto] = useState<File | null>(null);
  const [video, setVideo] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (photo && photo.size > MAX_PHOTO_BYTES) {
      setError("Photo must be under 8 MB.");
      return;
    }
    if (video && video.size > MAX_VIDEO_BYTES) {
      setError("Video must be under 300 MB.");
      return;
    }

    setSubmitting(true);
    const supabase = createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      router.push("/login?next=/contestants/new");
      return;
    }

    try {
      let photo_url: string | null = null;
      let video_url: string | null = null;

      if (photo) {
        const path = `${user.id}/${crypto.randomUUID()}-${photo.name}`;
        const { error: uploadError } = await supabase.storage.from("contestant-photos").upload(path, photo);
        if (uploadError) throw uploadError;
        photo_url = supabase.storage.from("contestant-photos").getPublicUrl(path).data.publicUrl;
      }

      if (video) {
        const path = `${user.id}/${crypto.randomUUID()}-${video.name}`;
        const { error: uploadError } = await supabase.storage.from("contestant-videos").upload(path, video);
        if (uploadError) throw uploadError;
        video_url = supabase.storage.from("contestant-videos").getPublicUrl(path).data.publicUrl;
      }

      const competitionId = await getActiveCompetitionId(supabase);
      const { error: insertError } = await supabase.from("contestants").insert({
        competition_id: competitionId,
        submitted_by: user.id,
        user_id: user.id,
        name: form.name,
        bio: form.bio || null,
        country: form.country || null,
        talent_description: form.talent_description || null,
        photo_url,
        video_url,
        status: "pending",
      });
      if (insertError) throw insertError;

      setSuccess(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  }

  async function getActiveCompetitionId(supabase: ReturnType<typeof createClient>) {
    const { data } = await supabase.from("competitions").select("id").eq("status", "active").limit(1).maybeSingle();
    return data?.id;
  }

  if (success) {
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center">
        <h1 className="text-2xl font-bold text-white">Entry submitted!</h1>
        <p className="mt-3 text-neutral-400">
          Your contestant profile is pending admin review. You&apos;ll appear on the leaderboard once approved.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-12">
      <h1 className="text-3xl font-bold text-white">Enter the Competition</h1>
      <p className="mt-2 text-sm text-neutral-400">
        Submit your talent — every entry is reviewed by our team before it goes live.
      </p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
        <input
          required
          placeholder="Name"
          className="input"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />
        <input
          required
          placeholder="Country"
          className="input"
          value={form.country}
          onChange={(e) => setForm({ ...form, country: e.target.value })}
        />
        <textarea
          required
          placeholder="Your talent (e.g. Opera singing, breakdancing, extreme unicycling…)"
          className="input min-h-20"
          value={form.talent_description}
          onChange={(e) => setForm({ ...form, talent_description: e.target.value })}
        />
        <textarea
          placeholder="Short bio"
          className="input min-h-20"
          value={form.bio}
          onChange={(e) => setForm({ ...form, bio: e.target.value })}
        />

        <div>
          <label className="mb-1 block text-sm text-neutral-400">Photo (max 8 MB)</label>
          <input type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} className="text-sm" />
        </div>
        <div>
          <label className="mb-1 block text-sm text-neutral-400">Performance video (max 300 MB)</label>
          <input type="file" accept="video/*" onChange={(e) => setVideo(e.target.files?.[0] ?? null)} className="text-sm" />
        </div>

        {error && <p className="text-sm text-red-400">{error}</p>}

        <button type="submit" disabled={submitting} className="btn-primary w-full">
          {submitting ? "Submitting…" : "Submit Entry"}
        </button>
      </form>
    </div>
  );
}
