import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Lock, MessageSquare, Users } from "lucide-react";
import { toast } from "sonner";
import type { KliqCommunity, KliqPost } from "../types";
import { kliqApi } from "../api";
import { Avatar } from "./Avatar";
import { PostCard } from "./PostCard";

const CATEGORIES = ["All", "Creators", "Photo", "Music", "Business"];

const compact = (n: number) =>
  n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : `${n}`;

export function Communities({ onOpenProfile }: { onOpenProfile?: (username: string) => void }) {
  const queryClient = useQueryClient();
  const [category, setCategory] = useState("All");
  const [open, setOpen] = useState<KliqCommunity | null>(null);

  const listKey = ["kliq365", "communities", category];
  const { data: communities, isPending } = useQuery({
    queryKey: listKey,
    queryFn: () => kliqApi.getCommunities(category),
  });

  const join = async (c: KliqCommunity) => {
    try {
      const updated = await kliqApi.toggleCommunityJoin(c.slug);
      queryClient.setQueryData<KliqCommunity[]>(listKey, (prev) =>
        (prev ?? []).map((x) => (x.id === updated.id ? updated : x)),
      );
      if (open?.id === updated.id) setOpen(updated);
      toast.success(updated.joined ? `Joined ${updated.name}` : `Left ${updated.name}`);
    } catch {
      toast.error("Couldn't update membership — please try again.");
    }
  };

  if (open) return <CommunityRoom community={open} onBack={() => setOpen(null)} onJoin={join} onOpenProfile={onOpenProfile} />;

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4">
      <div>
        <h1 className="font-display text-xl font-bold text-foreground">Kliqs</h1>
        <p className="text-sm text-muted-foreground">
          Communities built around what you actually care about.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCategory(c)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
              c === category
                ? "bg-primary text-primary-foreground"
                : "border border-border text-muted-foreground hover:text-foreground"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {isPending && (
        <div className="grid gap-4 sm:grid-cols-2">
          {[0, 1].map((i) => (
            <div key={i} className="h-64 animate-pulse rounded-2xl bg-card" />
          ))}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {communities?.map((c) => (
          <article key={c.id} className="overflow-hidden rounded-2xl border border-border bg-card">
            <button type="button" onClick={() => setOpen(c)} className="block w-full text-left">
              <img
                src={c.coverUrl}
                alt={c.name}
                loading="lazy"
                className="aspect-[16/7] w-full object-cover"
              />
            </button>
            <div className="space-y-2 p-4">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(c)}
                  className="font-semibold text-card-foreground hover:text-primary"
                >
                  {c.name}
                </button>
                {c.isPrivate && <Lock className="h-3.5 w-3.5 text-muted-foreground" />}
              </div>
              <p className="text-sm text-muted-foreground">{c.description}</p>
              <div className="flex items-center gap-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Users className="h-3.5 w-3.5" /> {compact(c.membersCount)} members
                </span>
                <span className="flex items-center gap-1">
                  <MessageSquare className="h-3.5 w-3.5" /> {c.postsToday} today
                </span>
              </div>
              <button
                type="button"
                onClick={() => join(c)}
                className={`mt-1 w-full rounded-full py-2 text-sm font-semibold transition-colors ${
                  c.joined
                    ? "border border-border text-foreground hover:bg-muted"
                    : "bg-primary text-primary-foreground"
                }`}
              >
                {c.joined ? "Joined" : c.isPrivate ? "Request to join" : "Join"}
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

function CommunityRoom({
  community,
  onBack,
  onJoin,
  onOpenProfile,
}: {
  community: KliqCommunity;
  onBack: () => void;
  onJoin: (c: KliqCommunity) => void;
  onOpenProfile?: ((username: string) => void) | undefined;
}) {
  const queryClient = useQueryClient();
  const postsKey = ["kliq365", "community-posts", community.slug];
  const { data: posts, isPending } = useQuery({
    queryKey: postsKey,
    queryFn: () => kliqApi.getCommunityPosts(community.slug),
  });

  const updatePost = (updated: KliqPost) => {
    queryClient.setQueryData<KliqPost[]>(postsKey, (prev) =>
      (prev ?? []).map((p) => (p.id === updated.id ? updated : p)),
    );
  };

  return (
    <div className="mx-auto w-full max-w-xl space-y-4">
      <button
        type="button"
        onClick={onBack}
        className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> All Kliqs
      </button>

      <header className="overflow-hidden rounded-2xl border border-border bg-card">
        <img src={community.coverUrl} alt={community.name} className="h-36 w-full object-cover" />
        <div className="space-y-3 p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="font-display text-lg font-bold text-card-foreground">
                {community.name}
              </h1>
              <p className="text-sm text-muted-foreground">{community.description}</p>
            </div>
            <button
              type="button"
              onClick={() => onJoin(community)}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${
                community.joined
                  ? "border border-border text-foreground hover:bg-muted"
                  : "bg-primary text-primary-foreground"
              }`}
            >
              {community.joined ? "Joined" : "Join"}
            </button>
          </div>
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Users className="h-3.5 w-3.5" /> {compact(community.membersCount)} members
            </span>
            <span className="flex items-center gap-1">
              <MessageSquare className="h-3.5 w-3.5" /> {community.postsToday} posts today
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Mods</span>
            {community.moderators.map((m) => (
              <button key={m.id} type="button" onClick={() => onOpenProfile?.(m.username)}>
                <Avatar user={m} size={24} />
              </button>
            ))}
          </div>
        </div>
      </header>

      {isPending &&
        [0, 1].map((i) => (
          <div key={i} className="h-40 animate-pulse rounded-2xl border border-border bg-card" />
        ))}

      {posts?.map((p) => (
        <PostCard key={p.id} post={p} onChange={updatePost} onAuthorClick={onOpenProfile ?? (() => {})} />
      ))}
    </div>
  );
}
