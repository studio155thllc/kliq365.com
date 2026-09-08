import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Award, Flame, Trophy } from "lucide-react";
import { toast } from "sonner";
import type { KliqAchievements, KliqBadgeTier } from "../types";
import { kliqApi } from "../api";

const TIER_STYLE: Record<KliqBadgeTier, string> = {
  bronze: "from-amber-700/40 to-amber-500/20 text-amber-500",
  silver: "from-slate-400/40 to-slate-200/20 text-slate-300",
  gold: "from-yellow-500/40 to-amber-300/20 text-yellow-400",
  legend: "from-fuchsia-600/40 to-cyan-400/20 text-fuchsia-400",
};

export function Badges() {
  const queryClient = useQueryClient();
  const key = ["kliq365", "achievements"];
  const { data, isPending } = useQuery({ queryKey: key, queryFn: () => kliqApi.getAchievements() });

  const claim = async (id: string) => {
    try {
      const updated = await kliqApi.claimBadge(id);
      queryClient.setQueryData<KliqAchievements>(key, updated);
      toast.success("Badge claimed");
    } catch {
      toast.error("Couldn't claim that badge.");
    }
  };

  if (isPending || !data) return <div className="h-64 animate-pulse rounded-2xl bg-card" />;

  const { level } = data;
  const levelPct = Math.min(100, Math.round((level.xp / level.xpToNext) * 100));

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4">
      <div>
        <h1 className="font-display text-xl font-bold text-foreground">Badges & levels</h1>
        <p className="text-sm text-muted-foreground">
          Earn XP for creating, going live and showing up for your community.
        </p>
      </div>

      <section className="rounded-3xl border border-border bg-card p-5">
        <div className="flex items-center gap-3">
          <span className="brand-gradient flex h-14 w-14 items-center justify-center rounded-2xl font-display text-xl font-bold text-primary-foreground">
            {level.level}
          </span>
          <div>
            <p className="font-display text-lg font-semibold text-foreground">{level.title}</p>
            <p className="text-sm text-muted-foreground">
              {level.xp.toLocaleString()} / {level.xpToNext.toLocaleString()} XP
            </p>
          </div>
          <span className="ml-auto flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-sm text-foreground">
            <Flame className="h-4 w-4 text-primary" /> {data.streakDays} day streak
          </span>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted">
          <div className="brand-gradient h-full" style={{ width: `${levelPct}%` }} />
        </div>
      </section>

      <div className="grid gap-3 sm:grid-cols-2">
        {data.badges.map((b) => {
          const complete = b.progress >= b.goal;
          const share = Math.min(100, Math.round((b.progress / b.goal) * 100));
          return (
            <article key={b.id} className="space-y-3 rounded-2xl border border-border bg-card p-4">
              <div className="flex items-center gap-3">
                <span
                  className={`flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br ${TIER_STYLE[b.tier]}`}
                >
                  {b.earnedAt ? <Trophy className="h-5 w-5" /> : <Award className="h-5 w-5" />}
                </span>
                <div className="min-w-0">
                  <p className="font-display text-sm font-semibold text-foreground">{b.name}</p>
                  <p className="text-xs capitalize text-muted-foreground">{b.tier}</p>
                </div>
                {b.earnedAt && (
                  <span className="ml-auto rounded-full bg-primary/15 px-2.5 py-1 text-xs font-semibold text-primary">
                    Earned
                  </span>
                )}
              </div>
              <p className="text-sm text-muted-foreground">{b.description}</p>
              <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                <div className="brand-gradient h-full" style={{ width: `${share}%` }} />
              </div>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>
                  {b.progress.toLocaleString()} / {b.goal.toLocaleString()}
                </span>
                {complete && !b.earnedAt && (
                  <button
                    type="button"
                    onClick={() => claim(b.id)}
                    className="rounded-full bg-primary px-3 py-1 font-semibold text-primary-foreground"
                  >
                    Claim
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
