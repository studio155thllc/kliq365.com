import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Users, Lock, Check, Plus, Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { KliqCommunity } from "../types";
import { kliqApi } from "../api";
import { Avatar } from "./Avatar";

export const COMMUNITIES_KEY = ["kliq365", "communities"];

const FALLBACK_CATEGORIES = [
  "All",
  "Creators",
  "Photo",
  "Gaming",
  "Music",
  "Lifestyle",
  "Business",
];

function formatCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

export function Communities({
  onOpenProfile,
}: {
  onOpenProfile?: (username: string) => void;
}) {
  const queryClient = useQueryClient();
  const [category, setCategory] = useState("All");
  const [pending, setPending] = useState<string | null>(null);

  const { data: communities, isLoading } = useQuery({
    queryKey: [...COMMUNITIES_KEY, category],
    queryFn: () => kliqApi.getCommunities(category),
  });

  const categories = useMemo(() => {
    const set = new Set<string>(FALLBACK_CATEGORIES);
    (communities ?? []).forEach((c) => set.add(c.category));
    return Array.from(set);
  }, [communities]);

  const toggleJoin = async (community: KliqCommunity) => {
    setPending(community.slug);
    // Optimistic update across any cached category lists.
    const patch = (list: KliqCommunity[] | undefined) =>
      (list ?? []).map((c) =>
        c.slug === community.slug
          ? { ...c, joined: !c.joined, membersCount: c.membersCount + (c.joined ? -1 : 1) }
          : c,
      );
    queryClient.setQueriesData<KliqCommunity[]>({ queryKey: COMMUNITIES_KEY }, patch);
    try {
      const updated = await kliqApi.toggleCommunityJoin(community.slug);
      queryClient.setQueriesData<KliqCommunity[]>({ queryKey: COMMUNITIES_KEY }, (list) =>
        (list ?? []).map((c) => (c.slug === updated.slug ? updated : c)),
      );
      toast.success(updated.joined ? `Joined ${updated.name}` : `Left ${updated.name}`);
    } catch {
      // Roll back on failure.
      queryClient.setQueriesData<KliqCommunity[]>({ queryKey: COMMUNITIES_KEY }, patch);
      toast.error("Something went wrong. Try again.");
    } finally {
      setPending(null);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Category filter */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
              category === cat
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:bg-muted/70"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-16 text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      ) : (communities ?? []).length === 0 ? (
        <p className="py-16 text-center text-sm text-muted-foreground">
          No communities in {category} yet.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {(communities ?? []).map((c) => (
            <article
              key={c.id}
              className="overflow-hidden rounded-2xl border border-border bg-card"
            >
              <div className="relative h-28 w-full">
                <img
                  src={c.coverUrl}
                  alt={c.name}
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
                <span className="absolute left-2 top-2 rounded-full bg-black/50 px-2 py-0.5 text-xs font-medium text-white">
                  {c.category}
                </span>
                {c.isPrivate && (
                  <span className="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-black/50 px-2 py-0.5 text-xs font-medium text-white">
                    <Lock className="h-3 w-3" /> Private
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-2 p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate font-semibold text-foreground">{c.name}</h3>
                    <p className="line-clamp-2 text-xs text-muted-foreground">{c.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleJoin(c)}
                    disabled={pending === c.slug}
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-sm font-semibold transition-colors disabled:opacity-60 ${
                      c.joined
                        ? "bg-muted text-foreground hover:bg-muted/70"
                        : "bg-primary text-primary-foreground hover:opacity-90"
                    }`}
                  >
                    {pending === c.slug ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : c.joined ? (
                      <>
                        <Check className="h-4 w-4" /> Joined
                      </>
                    ) : (
                      <>
                        <Plus className="h-4 w-4" /> Join
                      </>
                    )}
                  </button>
                </div>

                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" />
                    {formatCount(c.membersCount)} members
                  </span>
                  <span>{c.postsToday} posts today</span>
                </div>

                {c.moderators.length > 0 && (
                  <div className="flex items-center gap-2 pt-1">
                    <span className="text-xs text-muted-foreground">Mods</span>
                    <div className="flex -space-x-2">
                      {c.moderators.slice(0, 4).map((m) => (
                        <button
                          key={m.id || m.username}
                          type="button"
                          onClick={() => onOpenProfile?.(m.username)}
                          title={m.displayName}
                          className="rounded-full ring-2 ring-card"
                        >
                          <Avatar user={m} size={24} />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default Communities;
