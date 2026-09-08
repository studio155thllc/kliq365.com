import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Briefcase, Check, MapPin, Search } from "lucide-react";
import { toast } from "sonner";
import type { KliqJob } from "../types";
import { kliqApi } from "../api";
import { Avatar } from "./Avatar";

const TYPES = ["All", "Full-time", "Contract", "Paid gig", "Collab"];

const ago = (value: string) => {
  const mins = Math.round((Date.now() - new Date(value).getTime()) / 60_000);
  if (mins < 60) return `${mins}m ago`;
  if (mins < 1440) return `${Math.round(mins / 60)}h ago`;
  return `${Math.round(mins / 1440)}d ago`;
};

export function Jobs() {
  const queryClient = useQueryClient();
  const [type, setType] = useState("All");
  const [query, setQuery] = useState("");
  const [openJob, setOpenJob] = useState<KliqJob | null>(null);
  const [message, setMessage] = useState("");

  const listKey = ["kliq365", "jobs", type, query];
  const { data: jobs, isPending } = useQuery({
    queryKey: listKey,
    queryFn: () => kliqApi.getJobs(type, query),
  });

  const apply = async (job: KliqJob) => {
    try {
      const updated = await kliqApi.applyToJob(job.slug, message || "I'd love to work on this.");
      queryClient.setQueryData<KliqJob[]>(listKey, (prev) =>
        (prev ?? []).map((j) => (j.id === updated.id ? updated : j)),
      );
      setOpenJob(null);
      setMessage("");
      toast.success("Application sent");
    } catch {
      toast.error("Couldn't send your application.");
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4">
      <div>
        <h1 className="font-display text-xl font-bold text-foreground">Jobs & collabs</h1>
        <p className="text-sm text-muted-foreground">
          Paid gigs, brand deals and creator partnerships — apply in one tap.
        </p>
      </div>

      <label className="flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2.5">
        <Search className="h-4 w-4 text-muted-foreground" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search roles, brands or skills"
          className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
        />
      </label>

      <div className="flex flex-wrap gap-2">
        {TYPES.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setType(t)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
              t === type
                ? "bg-primary text-primary-foreground"
                : "border border-border text-muted-foreground hover:text-foreground"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {isPending && <div className="h-40 animate-pulse rounded-2xl bg-card" />}

      <div className="space-y-3">
        {jobs?.map((job) => (
          <article key={job.id} className="rounded-2xl border border-border bg-card p-4">
            <div className="flex items-start gap-3">
              <Avatar user={job.poster} size={40} />
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-base font-semibold text-foreground">{job.title}</h2>
                <p className="text-sm text-muted-foreground">
                  {job.org} · {ago(job.postedAt)}
                </p>
                <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Briefcase className="h-3.5 w-3.5" /> {job.type}
                  </span>
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" /> {job.location}
                    {job.remote ? " · Remote" : ""}
                  </span>
                  <span className="font-semibold text-foreground">{job.payRange}</span>
                </p>
              </div>
            </div>

            <p className="mt-3 text-sm text-muted-foreground">{job.description}</p>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              {job.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground"
                >
                  {tag}
                </span>
              ))}
              <button
                type="button"
                disabled={job.applied}
                onClick={() => setOpenJob(job)}
                className={`ml-auto rounded-full px-4 py-1.5 text-xs font-semibold ${
                  job.applied
                    ? "border border-border text-muted-foreground"
                    : "bg-primary text-primary-foreground"
                }`}
              >
                {job.applied ? (
                  <span className="flex items-center gap-1">
                    <Check className="h-3.5 w-3.5" /> Applied
                  </span>
                ) : (
                  "Apply"
                )}
              </button>
            </div>

            {openJob?.id === job.id && (
              <div className="mt-3 space-y-2 border-t border-border pt-3">
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={3}
                  placeholder="Add a short note and a link to your best work…"
                  className="w-full rounded-xl border border-border bg-background p-3 text-sm text-foreground outline-none"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => apply(job)}
                    className="rounded-full bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground"
                  >
                    Send application
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpenJob(null)}
                    className="rounded-full border border-border px-4 py-1.5 text-xs font-semibold text-muted-foreground"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </article>
        ))}
        {jobs?.length === 0 && (
          <p className="rounded-2xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
            No openings match that search yet.
          </p>
        )}
      </div>
    </div>
  );
}
