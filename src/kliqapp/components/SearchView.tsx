import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Hash, Search as SearchIcon } from "lucide-react";
import type { KliqSearchSort, KliqSearchType } from "../types";
import { kliqApi } from "../api";
import { Avatar } from "./Avatar";
import { PostCard } from "./PostCard";

const TYPES: { id: KliqSearchType; label: string }[] = [
  { id: "all", label: "All" },
  { id: "people", label: "People" },
  { id: "posts", label: "Posts" },
  { id: "videos", label: "Videos" },
  { id: "kliqs", label: "Kliqs" },
  { id: "tags", label: "Tags" },
];

const WITHIN = [
  { value: 0, label: "Any time" },
  { value: 1, label: "Today" },
  { value: 7, label: "This week" },
  { value: 30, label: "This month" },
];

export function SearchView({ onOpenProfile }: { onOpenProfile?: (username: string) => void }) {
  const [query, setQuery] = useState("");
  const [type, setType] = useState<KliqSearchType>("all");
  const [sort, setSort] = useState<KliqSearchSort>("top");
  const [within, setWithin] = useState(0);

  const filters = { query, type, sort, within };
  const { data, isPending } = useQuery({
    queryKey: ["kliq365", "search", query, type, sort, within],
    queryFn: () => kliqApi.search(filters),
  });

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4">
      <div>
        <h1 className="font-display text-xl font-bold text-foreground">Search</h1>
        <p className="text-sm text-muted-foreground">
          Filter by people, posts, videos, Kliqs, tags and time.
        </p>
      </div>

      <label className="flex items-center gap-2 rounded-full border border-border bg-card px-4 py-3">
        <SearchIcon className="h-4 w-4 text-muted-foreground" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search Kliq365"
          className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
        />
      </label>

      <div className="flex flex-wrap gap-2">
        {TYPES.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setType(t.id)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
              t.id === type
                ? "bg-primary text-primary-foreground"
                : "border border-border text-muted-foreground hover:text-foreground"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-muted-foreground">Sort</span>
        {(["top", "recent"] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setSort(s)}
            className={`rounded-full px-3 py-1 font-medium ${
              s === sort ? "bg-muted text-foreground" : "text-muted-foreground"
            }`}
          >
            {s === "top" ? "Top" : "Most recent"}
          </button>
        ))}
        <span className="ml-2 text-muted-foreground">When</span>
        {WITHIN.map((w) => (
          <button
            key={w.value}
            type="button"
            onClick={() => setWithin(w.value)}
            className={`rounded-full px-3 py-1 font-medium ${
              w.value === within ? "bg-muted text-foreground" : "text-muted-foreground"
            }`}
          >
            {w.label}
          </button>
        ))}
      </div>

      {isPending && <div className="h-40 animate-pulse rounded-2xl bg-card" />}

      {data && (
        <div className="space-y-6">
          {data.people.length > 0 && (
            <section className="space-y-2">
              <h2 className="font-display text-sm font-semibold text-foreground">People</h2>
              {data.people.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onOpenProfile?.(p.username)}
                  className="flex w-full items-center gap-3 rounded-2xl border border-border bg-card p-3 text-left"
                >
                  <Avatar user={p} size={40} />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">{p.displayName}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      @{p.username} · {p.followersCount.toLocaleString()} followers
                    </p>
                  </div>
                </button>
              ))}
            </section>
          )}

          {data.kliqs.length > 0 && (
            <section className="space-y-2">
              <h2 className="font-display text-sm font-semibold text-foreground">Kliqs</h2>
              {data.kliqs.map((c) => (
                <div key={c.id} className="rounded-2xl border border-border bg-card p-3">
                  <p className="text-sm font-medium text-foreground">{c.name}</p>
                  <p className="text-xs text-muted-foreground">{c.description}</p>
                </div>
              ))}
            </section>
          )}

          {data.videos.length > 0 && (
            <section className="space-y-2">
              <h2 className="font-display text-sm font-semibold text-foreground">Videos</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {data.videos.map((v) => (
                  <div key={v.id} className="overflow-hidden rounded-2xl border border-border bg-card">
                    <img
                      src={v.posterUrl}
                      alt={v.title}
                      loading="lazy"
                      className="aspect-video w-full object-cover"
                    />
                    <p className="p-3 text-sm text-foreground">{v.title}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {data.tags.length > 0 && (
            <section className="space-y-2">
              <h2 className="font-display text-sm font-semibold text-foreground">Tags</h2>
              <div className="flex flex-wrap gap-2">
                {data.tags.map((t) => (
                  <span
                    key={t.tag}
                    className="flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-xs text-muted-foreground"
                  >
                    <Hash className="h-3 w-3" />
                    {t.tag} · {t.postsCount}
                  </span>
                ))}
              </div>
            </section>
          )}

          {data.posts.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-sm font-semibold text-foreground">Posts</h2>
              {data.posts.map((p) => (
                <PostCard key={p.id} post={p} onChange={() => {}} onAuthorClick={(u) => onOpenProfile?.(u)} />
              ))}
            </section>
          )}

          {data.people.length + data.posts.length + data.videos.length + data.kliqs.length + data.tags.length ===
            0 && (
            <p className="rounded-2xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
              Nothing matched those filters.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
