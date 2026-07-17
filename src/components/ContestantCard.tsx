import Link from "next/link";
import type { Contestant } from "@/types/database";

export default function ContestantCard({ contestant }: { contestant: Contestant }) {
  return (
    <Link
      href={`/contestants/${contestant.id}`}
      className="card group overflow-hidden transition hover:-translate-y-1 hover:shadow-ember"
    >
      <div className="aspect-[4/5] w-full overflow-hidden bg-arena-blood/30">
        {contestant.photo_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={contestant.photo_url}
            alt={contestant.name}
            className="h-full w-full object-cover transition group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-5xl font-display font-bold text-white/20">
            {contestant.name[0]}
          </div>
        )}
      </div>
      <div className="p-4">
        <p className="font-display text-lg font-bold text-white">{contestant.name}</p>
        <p className="text-xs uppercase tracking-wide text-arena-gold">{contestant.country}</p>
        {contestant.talent_description && (
          <p className="mt-2 line-clamp-2 text-sm text-neutral-400">{contestant.talent_description}</p>
        )}
      </div>
    </Link>
  );
}
