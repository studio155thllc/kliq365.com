import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, Circle, CheckCircle2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import type { KliqTrust } from "../types";
import { kliqApi } from "../api";

const LEVELS: Record<string, { label: string; blurb: string }> = {
  none: { label: "Unverified", blurb: "Finish the basics to start building trust." },
  basic: { label: "Trusted member", blurb: "You're partway to the verified badge." },
  verified: { label: "Verified creator", blurb: "Your badge is live across Kliq365." },
  official: { label: "Official account", blurb: "Reserved for brands and organisations." },
};

const CATEGORIES = ["Creator", "Brand", "Public figure", "Organisation"];

export function Verification() {
  const queryClient = useQueryClient();
  const key = ["kliq365", "trust"];
  const { data: trust, isPending } = useQuery({ queryKey: key, queryFn: () => kliqApi.getTrust() });
  const [category, setCategory] = useState(CATEGORIES[0]!);
  const [links, setLinks] = useState("");

  const submit = async () => {
    try {
      const updated = await kliqApi.requestVerification(category, links);
      queryClient.setQueryData<KliqTrust>(key, updated);
      toast.success("Verification request submitted for review");
    } catch {
      toast.error("Couldn't submit your request.");
    }
  };

  const startIdCheck = async () => {
    try {
      const { url } = await kliqApi.startIdentityCheck();
      if (url) {
        window.location.href = url;
        return;
      }
      toast.success("ID checks go live once the server is connected.");
    } catch {
      toast.error("Couldn't start the ID check.");
    }
  };

  if (isPending || !trust) return <div className="h-64 animate-pulse rounded-2xl bg-card" />;

  const level = LEVELS[trust.level]!;

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4">
      <div>
        <h1 className="font-display text-xl font-bold text-foreground">Verification & trust</h1>
        <p className="text-sm text-muted-foreground">
          A stronger account gets better reach, higher payout limits and the blue badge.
        </p>
      </div>

      <section className="rounded-3xl border border-border bg-card p-5">
        <div className="flex items-center gap-3">
          <span className="brand-gradient flex h-12 w-12 items-center justify-center rounded-2xl">
            <ShieldCheck className="h-6 w-6 text-primary-foreground" />
          </span>
          <div>
            <p className="font-display text-lg font-semibold text-foreground">{level.label}</p>
            <p className="text-sm text-muted-foreground">{level.blurb}</p>
          </div>
          <span className="ml-auto font-display text-2xl font-bold text-primary">
            {trust.score}
          </span>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted">
          <div className="brand-gradient h-full" style={{ width: `${trust.score}%` }} />
        </div>
      </section>

      <section className="space-y-2 rounded-2xl border border-border bg-card p-4">
        <h2 className="font-display text-sm font-semibold text-foreground">Trust checklist</h2>
        {trust.checks.map((c) => (
          <div key={c.id} className="flex items-start gap-3 py-1.5">
            {c.done ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 text-primary" />
            ) : (
              <Circle className="mt-0.5 h-4 w-4 text-muted-foreground" />
            )}
            <div>
              <p className="text-sm font-medium text-foreground">{c.label}</p>
              <p className="text-xs text-muted-foreground">{c.description}</p>
            </div>
          </div>
        ))}
        <button
          type="button"
          onClick={startIdCheck}
          className="mt-2 w-full rounded-full border border-border px-4 py-2 text-sm font-semibold text-foreground hover:bg-muted"
        >
          Check my ID now
        </button>
        <p className="text-xs text-muted-foreground">
          Photo ID and a selfie are handled by our identity partner — the images never touch
          Kliq365.
        </p>
      </section>

      <section className="space-y-3 rounded-2xl border border-border bg-card p-4">
        <h2 className="flex items-center gap-2 font-display text-sm font-semibold text-foreground">
          <BadgeCheck className="h-4 w-4 text-primary" /> Apply for the badge
        </h2>
        {trust.pendingReview ? (
          <p className="rounded-xl bg-muted p-3 text-sm text-foreground">
            Your request is in review. Most decisions land within 5 business days.
          </p>
        ) : (
          <>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCategory(c)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium ${
                    c === category
                      ? "bg-primary text-primary-foreground"
                      : "border border-border text-muted-foreground"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
            <textarea
              value={links}
              onChange={(e) => setLinks(e.target.value)}
              rows={3}
              placeholder="Links that prove who you are — press, official site, other profiles"
              className="w-full rounded-xl border border-border bg-background p-3 text-sm text-foreground outline-none"
            />
            <button
              type="button"
              onClick={submit}
              className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
            >
              Submit for review
            </button>
          </>
        )}
      </section>
    </div>
  );
}
