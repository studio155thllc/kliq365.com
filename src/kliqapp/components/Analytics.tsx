import { useQuery } from "@tanstack/react-query";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { kliqApi } from "../api";
import { compact, money } from "../lib/time";

function Stat({ label, value, change }: { label: string; value: string; change: number }) {
  const up = change >= 0;
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-2xl font-bold text-card-foreground">{value}</p>
      <p
        className={`mt-1 flex items-center gap-1 text-xs font-medium ${
          up ? "text-accent" : "text-destructive"
        }`}
      >
        {up ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
        {Math.abs(change).toFixed(1)}% vs last 14 days
      </p>
    </div>
  );
}

export function Analytics() {
  const { data, isPending } = useQuery({
    queryKey: ["kliq365", "analytics"],
    queryFn: () => kliqApi.getAnalytics(),
  });

  if (isPending || !data) {
    return <div className="mx-auto h-96 w-full max-w-3xl animate-pulse rounded-2xl bg-card" />;
  }

  const max = Math.max(...data.daily.map((d) => d.views));

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4">
      <h1 className="font-display text-xl font-bold text-foreground">Creator analytics</h1>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Followers" value={compact(data.followers)} change={data.followersChangePct} />
        <Stat
          label="Impressions"
          value={compact(data.impressions)}
          change={data.impressionsChangePct}
        />
        <Stat
          label="Engagement"
          value={`${data.engagementRatePct.toFixed(1)}%`}
          change={data.engagementChangePct}
        />
        <Stat
          label="Earnings"
          value={money(data.earningsCents)}
          change={data.earningsChangePct}
        />
      </div>

      <section className="rounded-2xl border border-border bg-card p-4">
        <h2 className="text-sm font-semibold text-card-foreground">Views · last 14 days</h2>
        <div className="mt-4 flex h-40 items-end gap-1.5">
          {data.daily.map((d) => (
            <div key={d.date} className="group flex flex-1 flex-col items-center gap-1">
              <div
                className="w-full rounded-t bg-gradient-to-t from-primary/40 to-primary transition-opacity group-hover:opacity-80"
                style={{ height: `${Math.max(6, (d.views / max) * 100)}%` }}
                title={`${d.date}: ${compact(d.views)} views`}
              />
              <span className="text-[9px] text-muted-foreground">{d.date.slice(8)}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-border bg-card">
        <h2 className="border-b border-border p-4 text-sm font-semibold text-card-foreground">
          Top performing posts
        </h2>
        <ul className="divide-y divide-border">
          {data.topPosts.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-4 p-4">
              <span className="min-w-0 truncate text-sm text-card-foreground">{p.text}</span>
              <span className="shrink-0 text-xs text-muted-foreground">
                {compact(p.views)} views · {compact(p.likes)} likes
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
