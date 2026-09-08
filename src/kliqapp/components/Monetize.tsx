import { useEffect, useState } from "react";
import { Check, Coins, CreditCard, Crown, Gift, Loader2, Wallet } from "lucide-react";
import { toast } from "sonner";
import { kliqApi } from "../api";
import type { KliqEarnings, KliqTier } from "../types";
import { Avatar } from "./Avatar";

const money = (cents: number) =>
  (cents / 100).toLocaleString(undefined, { style: "currency", currency: "USD" });

const dateLabel = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });

const TIP_AMOUNTS = [200, 500, 1000, 2500];

export function Monetize({ onOpenProfile }: { onOpenProfile?: (username: string) => void }) {
  const [earnings, setEarnings] = useState<KliqEarnings | null>(null);
  const [tiers, setTiers] = useState<KliqTier[]>([]);
  const [tipAmount, setTipAmount] = useState(500);
  const [tipping, setTipping] = useState(false);
  const [payingOut, setPayingOut] = useState(false);

  useEffect(() => {
    let live = true;
    Promise.all([kliqApi.getEarnings(), kliqApi.getTiers()]).then(([e, t]) => {
      if (!live) return;
      setEarnings(e);
      setTiers(t);
    });
    return () => {
      live = false;
    };
  }, []);

  const subscribe = async (tier: KliqTier) => {
    const updated = await kliqApi.toggleSubscription(tier.id);
    setTiers((prev) => prev.map((t) => (t.id === updated.id ? { ...updated } : t)));
    toast.success(updated.subscribed ? `Subscribed to ${updated.name}` : `Left ${updated.name}`);
  };

  const tip = async () => {
    setTipping(true);
    try {
      await kliqApi.sendTip("studio155th", tipAmount);
      const fresh = await kliqApi.getEarnings();
      setEarnings({ ...fresh });
      toast.success(`Tip of ${money(tipAmount)} sent`);
    } finally {
      setTipping(false);
    }
  };

  const payout = async () => {
    setPayingOut(true);
    try {
      const res = await kliqApi.requestPayout();
      const fresh = await kliqApi.getEarnings();
      setEarnings({ ...fresh });
      toast.success(`Payout of ${money(res.amountCents)} requested`);
    } finally {
      setPayingOut(false);
    }
  };

  if (!earnings) {
    return (
      <div className="flex h-64 items-center justify-center text-muted-foreground">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-2xl font-bold">Earn</h1>
        <p className="text-sm text-muted-foreground">
          Tips, memberships and payouts — creators keep the relationship, not just the reach.
        </p>
      </header>

      {/* Wallet */}
      <section className="rounded-2xl border border-border bg-card p-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Wallet className="h-4 w-4" /> Available balance
            </p>
            <p className="font-display text-4xl font-bold">{money(earnings.balanceCents)}</p>
            <p className="text-xs text-muted-foreground">
              Next automatic payout {dateLabel(earnings.payoutDate)}
            </p>
          </div>
          <button
            type="button"
            onClick={payout}
            disabled={payingOut || earnings.balanceCents === 0}
            className="flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-50"
          >
            {payingOut ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
            Cash out
          </button>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {[
            { label: "Tips", value: earnings.tipsCents },
            { label: "Memberships", value: earnings.subsCents },
            { label: "Shop sales", value: earnings.salesCents },
          ].map((s) => (
            <div key={s.label} className="rounded-xl bg-muted/50 p-3">
              <p className="text-xs text-muted-foreground">{s.label}</p>
              <p className="text-lg font-semibold">{money(s.value)}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          This month {money(earnings.monthCents)} ·{" "}
          <span className="text-primary">+{earnings.monthChangePct}%</span> vs last month
        </p>
      </section>

      {/* Tip jar */}
      <section className="rounded-2xl border border-border bg-card p-5">
        <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
          <Gift className="h-5 w-5 text-primary" /> Tip jar
        </h2>
        <p className="text-sm text-muted-foreground">Send a one-off tip. No middleman fees on Kliq365.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {TIP_AMOUNTS.map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => setTipAmount(a)}
              className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                tipAmount === a
                  ? "border-primary bg-primary/15 text-primary"
                  : "border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {money(a)}
            </button>
          ))}
          <button
            type="button"
            onClick={tip}
            disabled={tipping}
            className="flex items-center gap-2 rounded-full bg-foreground px-5 py-2 text-sm font-semibold text-background disabled:opacity-50"
          >
            {tipping ? <Loader2 className="h-4 w-4 animate-spin" /> : <Coins className="h-4 w-4" />}
            Send tip
          </button>
        </div>
      </section>

      {/* Membership tiers */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold">Memberships</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {tiers.map((tier) => (
            <div
              key={tier.id}
              className={`relative flex flex-col rounded-2xl border p-5 ${
                tier.popular ? "border-primary bg-primary/5" : "border-border bg-card"
              }`}
            >
              {tier.popular && (
                <span className="absolute -top-2.5 left-5 rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-semibold text-primary-foreground">
                  Most popular
                </span>
              )}
              <p className="flex items-center gap-2 font-semibold">
                <Crown className="h-4 w-4 text-primary" /> {tier.name}
              </p>
              <p className="mt-1">
                <span className="font-display text-2xl font-bold">{money(tier.priceCents)}</span>
                <span className="text-sm text-muted-foreground">/month</span>
              </p>
              <ul className="mt-3 flex-1 space-y-2 text-sm text-muted-foreground">
                {tier.perks.map((p) => (
                  <li key={p} className="flex gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    {p}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-muted-foreground">
                {tier.subscribers.toLocaleString()} members
              </p>
              <button
                type="button"
                onClick={() => subscribe(tier)}
                className={`mt-3 rounded-full px-4 py-2 text-sm font-semibold ${
                  tier.subscribed
                    ? "border border-border text-foreground"
                    : "bg-primary text-primary-foreground"
                }`}
              >
                {tier.subscribed ? "Member · Cancel" : "Join"}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Supporters */}
      <section className="rounded-2xl border border-border bg-card p-5">
        <h2 className="font-display text-lg font-semibold">Top supporters</h2>
        <ul className="mt-3 divide-y divide-border">
          {earnings.supporters.map((s) => (
            <li key={s.user.id} className="flex items-center gap-3 py-3">
              <button type="button" onClick={() => onOpenProfile?.(s.user.username)}>
                <Avatar user={s.user} size={40} />
              </button>
              <div className="min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => onOpenProfile?.(s.user.username)}
                  className="truncate text-sm font-semibold hover:underline"
                >
                  {s.user.displayName}
                </button>
                <p className="truncate text-xs text-muted-foreground">
                  {s.tierName} · since {dateLabel(s.since)}
                </p>
              </div>
              <span className="text-sm font-semibold">{money(s.totalCents)}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Payouts */}
      <section className="rounded-2xl border border-border bg-card p-5">
        <h2 className="font-display text-lg font-semibold">Payout history</h2>
        <ul className="mt-3 divide-y divide-border">
          {earnings.payouts.map((p) => (
            <li key={p.id} className="flex items-center justify-between py-3 text-sm">
              <div>
                <p className="font-medium">{p.label}</p>
                <p className="text-xs text-muted-foreground">{dateLabel(p.date)}</p>
              </div>
              <div className="text-right">
                <p className="font-semibold">{money(p.amountCents)}</p>
                <p
                  className={`text-xs ${
                    p.status === "paid" ? "text-muted-foreground" : "text-primary"
                  }`}
                >
                  {p.status === "paid" ? "Paid" : "Pending"}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
