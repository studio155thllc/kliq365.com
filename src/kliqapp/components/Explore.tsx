import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, TrendingUp } from "lucide-react";
import { kliqApi } from "../api";
import { compact } from "../lib/time";
import { Avatar } from "./Avatar";

const TRENDING = ["#creators", "#goldenhour", "#kliqlive", "#brunch", "#nyc", "#behindthescenes"];

export function Explore({ onOpenProfile }: { onOpenProfile: (username: string) => void }) {
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");

  const { data: posts, isPending } = useQuery({
    queryKey: ["kliq365", "explore", query],
    queryFn: () => kliqApi.getExplore(query || undefined),
  });

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4">
      <h1 className="font-display text-xl font-bold text-foreground">Explore</h1>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setQuery(input.trim());
        }}
        className="flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2.5"
      >
        <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Search creators, hashtags, posts"
          className="w-full bg-transparent text-sm text-card-foreground placeholder:text-muted-foreground focus:outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setInput("");
              setQuery("");
            }}
            className="text-xs text-muted-foreground hover:text-foreground"
          >
            Clear
          </button>
        )}
      </form>

      <div className="flex flex-wrap items-center gap-2">
        <span className="flex items-center gap-1 text-xs font-semibold text-muted-foreground">
          <TrendingUp className="h-3.5 w-3.5" /> Trending
        </span>
        {TRENDING.map((tag) => (
          <button
            key={tag}
            type="button"
            onClick={() => {
              setInput(tag);
              setQuery(tag);
            }}
            className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground transition-colors hover:border-primary hover:text-primary"
          >
            {tag}
          </button>
        ))}
      </div>

      {isPending && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="aspect-square animate-pulse rounded-2xl bg-card" />
          ))}
        </div>
      )}

      {posts && posts.length === 0 && (
        <p className="rounded-2xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
          Nothing matched “{query}”. Try another creator or hashtag.
        </p>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {posts?.map((post) => (
          <button
            key={post.id}
            type="button"
            onClick={() => onOpenProfile(post.author.username)}
            className="group relative aspect-square overflow-hidden rounded-2xl border border-border bg-card text-left"
          >
            {post.mediaUrl && post.mediaType === "image" ? (
              <img
                src={post.mediaUrl}
                alt={post.text.slice(0, 80)}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
            ) : (
              <span className="flex h-full w-full items-center p-4 text-sm text-card-foreground">
                {post.text}
              </span>
            )}
            <span className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-gradient-to-t from-black/75 to-transparent p-2.5">
              <Avatar user={post.author} size={22} />
              <span className="truncate text-xs font-medium text-white">
                @{post.author.username}
              </span>
              <span className="ml-auto text-xs text-white/80">{compact(post.likesCount)} ♥</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
