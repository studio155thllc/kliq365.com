import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { MapPin, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { kliqApi } from "../api";
import { Avatar } from "./Avatar";
import { money, timeAgo } from "../lib/time";

const CATEGORIES = ["All", "Digital", "Merch", "Services"];

export function Marketplace() {
  const [category, setCategory] = useState("All");
  const { data: listings, isPending } = useQuery({
    queryKey: ["kliq365", "listings", category],
    queryFn: () => kliqApi.getListings(category),
  });

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4">
      <h1 className="font-display text-xl font-bold text-foreground">Marketplace</h1>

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
            <div key={i} className="h-72 animate-pulse rounded-2xl bg-card" />
          ))}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {listings?.map((l) => (
          <article key={l.id} className="overflow-hidden rounded-2xl border border-border bg-card">
            <img
              src={l.imageUrl}
              alt={l.title}
              loading="lazy"
              className="aspect-[4/3] w-full object-cover"
            />
            <div className="space-y-2 p-4">
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-semibold leading-snug text-card-foreground">{l.title}</h2>
                <span className="shrink-0 font-display font-bold text-primary">
                  {money(l.priceCents, l.currency)}
                </span>
              </div>
              <p className="text-sm text-muted-foreground">{l.description}</p>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Avatar user={l.seller} size={22} />
                <span>@{l.seller.username}</span>
                <span>· {timeAgo(l.createdAt)}</span>
                {l.location && (
                  <span className="flex items-center gap-0.5">
                    <MapPin className="h-3 w-3" /> {l.location}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => toast.success(`${l.title} added to your cart`)}
                className="mt-1 flex w-full items-center justify-center gap-2 rounded-full bg-primary py-2 text-sm font-semibold text-primary-foreground"
              >
                <ShoppingBag className="h-4 w-4" /> Buy now
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
