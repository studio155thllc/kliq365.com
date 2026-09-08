import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Megaphone, Pin } from "lucide-react";
import type { KliqAnnouncement } from "../types";
import { kliqApi } from "../api";
import { Avatar } from "./Avatar";

const CATEGORIES = ["All", "Product", "Safety", "Release"];

const when = (value: string) =>
  new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric" });

export function News() {
  const queryClient = useQueryClient();
  const [category, setCategory] = useState("All");
  const key = ["kliq365", "announcements", category];
  const { data: items, isPending } = useQuery({
    queryKey: key,
    queryFn: () => kliqApi.getAnnouncements(category),
  });

  const markRead = async (item: KliqAnnouncement) => {
    if (item.readByMe) return;
    const updated = await kliqApi.markAnnouncementRead(item.id);
    queryClient.setQueryData<KliqAnnouncement[]>(key, (prev) =>
      (prev ?? []).map((a) => (a.id === updated.id ? updated : a)),
    );
  };

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4">
      <div>
        <h1 className="font-display text-xl font-bold text-foreground">News</h1>
        <p className="text-sm text-muted-foreground">
          Product updates, safety changes and release notes from the Kliq365 team.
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

      {isPending && <div className="h-40 animate-pulse rounded-2xl bg-card" />}

      <div className="space-y-3">
        {items?.map((item) => (
          <article
            key={item.id}
            onMouseEnter={() => markRead(item)}
            className="overflow-hidden rounded-2xl border border-border bg-card"
          >
            {item.coverUrl && (
              <img
                src={item.coverUrl}
                alt={item.title}
                loading="lazy"
                className="aspect-[16/6] w-full object-cover"
              />
            )}
            <div className="space-y-2 p-4">
              <div className="flex items-center gap-2 text-xs">
                <span className="flex items-center gap-1 rounded-full bg-primary/15 px-2.5 py-1 font-medium text-primary">
                  <Megaphone className="h-3 w-3" /> {item.category}
                </span>
                {item.pinned && (
                  <span className="flex items-center gap-1 text-muted-foreground">
                    <Pin className="h-3 w-3" /> Pinned
                  </span>
                )}
                <span className="ml-auto text-muted-foreground">{when(item.publishedAt)}</span>
                {!item.readByMe && <span className="h-2 w-2 rounded-full bg-primary" aria-label="Unread" />}
              </div>
              <h2 className="font-display text-base font-semibold text-foreground">{item.title}</h2>
              <p className="text-sm text-muted-foreground">{item.body}</p>
              <div className="flex items-center gap-2 pt-1">
                <Avatar user={item.author} size={24} />
                <span className="text-xs text-muted-foreground">{item.author.displayName}</span>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
