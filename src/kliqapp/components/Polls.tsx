import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowBigUp, HelpCircle, Plus, X } from "lucide-react";
import { toast } from "sonner";
import type { KliqPoll, KliqQuestion } from "../types";
import { kliqApi } from "../api";
import { Avatar } from "./Avatar";

const pct = (votes: number, total: number) => (total ? Math.round((votes / total) * 100) : 0);

export function Polls() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<"polls" | "qa">("polls");

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4">
      <div>
        <h1 className="font-display text-xl font-bold text-foreground">Polls & Q&amp;A</h1>
        <p className="text-sm text-muted-foreground">
          Ask your audience anything — results update live.
        </p>
      </div>

      <div className="flex gap-2">
        {(["polls", "qa"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
              tab === t
                ? "bg-primary text-primary-foreground"
                : "border border-border text-muted-foreground hover:text-foreground"
            }`}
          >
            {t === "polls" ? "Polls" : "Q&A"}
          </button>
        ))}
      </div>

      {tab === "polls" ? <PollsTab queryClient={queryClient} /> : <QaTab queryClient={queryClient} />}
    </div>
  );
}

function PollsTab({ queryClient }: { queryClient: ReturnType<typeof useQueryClient> }) {
  const key = ["kliq365", "polls"];
  const { data: polls, isPending } = useQuery({ queryKey: key, queryFn: () => kliqApi.getPolls() });
  const [creating, setCreating] = useState(false);
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(["", ""]);

  const vote = async (poll: KliqPoll, optionId: string) => {
    if (poll.myVoteOptionId) return;
    try {
      const updated = await kliqApi.votePoll(poll.id, optionId);
      queryClient.setQueryData<KliqPoll[]>(key, (prev) =>
        (prev ?? []).map((p) => (p.id === updated.id ? updated : p)),
      );
    } catch {
      toast.error("Couldn't record your vote.");
    }
  };

  const create = async () => {
    const clean = options.map((o) => o.trim()).filter(Boolean);
    if (!question.trim() || clean.length < 2) {
      toast.error("Add a question and at least two options.");
      return;
    }
    try {
      const poll = await kliqApi.createPoll(question.trim(), clean);
      queryClient.setQueryData<KliqPoll[]>(key, (prev) => [poll, ...(prev ?? [])]);
      setCreating(false);
      setQuestion("");
      setOptions(["", ""]);
      toast.success("Poll published");
    } catch {
      toast.error("Couldn't publish that poll.");
    }
  };

  return (
    <div className="space-y-3">
      {creating ? (
        <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask something…"
            className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-none"
          />
          {options.map((o, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                value={o}
                onChange={(e) =>
                  setOptions((prev) => prev.map((v, idx) => (idx === i ? e.target.value : v)))
                }
                placeholder={`Option ${i + 1}`}
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none"
              />
              {options.length > 2 && (
                <button
                  type="button"
                  aria-label="Remove option"
                  onClick={() => setOptions((prev) => prev.filter((_, idx) => idx !== i))}
                  className="rounded-full border border-border p-1.5 text-muted-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}
          <div className="flex flex-wrap gap-2">
            {options.length < 4 && (
              <button
                type="button"
                onClick={() => setOptions((prev) => [...prev, ""])}
                className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-muted-foreground"
              >
                Add option
              </button>
            )}
            <button
              type="button"
              onClick={create}
              className="ml-auto rounded-full bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground"
            >
              Publish
            </button>
            <button
              type="button"
              onClick={() => setCreating(false)}
              className="rounded-full border border-border px-4 py-1.5 text-xs font-semibold text-muted-foreground"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-border py-3 text-sm font-semibold text-muted-foreground hover:text-foreground"
        >
          <Plus className="h-4 w-4" /> Create a poll
        </button>
      )}

      {isPending && <div className="h-40 animate-pulse rounded-2xl bg-card" />}

      {polls?.map((poll) => (
        <article key={poll.id} className="space-y-3 rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center gap-2">
            <Avatar user={poll.author} size={32} />
            <div className="text-sm">
              <p className="font-medium text-foreground">{poll.author.displayName}</p>
              <p className="text-xs text-muted-foreground">{poll.totalVotes} votes</p>
            </div>
          </div>
          <h2 className="font-display text-base font-semibold text-foreground">{poll.question}</h2>
          <div className="space-y-2">
            {poll.options.map((o) => {
              const share = pct(o.votes, poll.totalVotes);
              const mine = poll.myVoteOptionId === o.id;
              return (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => vote(poll, o.id)}
                  className={`relative w-full overflow-hidden rounded-xl border px-3 py-2.5 text-left text-sm ${
                    mine ? "border-primary text-foreground" : "border-border text-foreground"
                  }`}
                >
                  {poll.myVoteOptionId && (
                    <span
                      className="absolute inset-y-0 left-0 bg-primary/15"
                      style={{ width: `${share}%` }}
                      aria-hidden
                    />
                  )}
                  <span className="relative flex items-center justify-between">
                    <span>{o.label}</span>
                    {poll.myVoteOptionId && <span className="font-semibold">{share}%</span>}
                  </span>
                </button>
              );
            })}
          </div>
        </article>
      ))}
    </div>
  );
}

function QaTab({ queryClient }: { queryClient: ReturnType<typeof useQueryClient> }) {
  const key = ["kliq365", "questions"];
  const { data: questions, isPending } = useQuery({
    queryKey: key,
    queryFn: () => kliqApi.getQuestions(),
  });
  const [text, setText] = useState("");

  const ask = async () => {
    if (!text.trim()) return;
    try {
      const q = await kliqApi.askQuestion(text.trim());
      queryClient.setQueryData<KliqQuestion[]>(key, (prev) => [q, ...(prev ?? [])]);
      setText("");
      toast.success("Question posted");
    } catch {
      toast.error("Couldn't post that question.");
    }
  };

  const upvote = async (q: KliqQuestion) => {
    try {
      const updated = await kliqApi.upvoteQuestion(q.id);
      queryClient.setQueryData<KliqQuestion[]>(key, (prev) =>
        (prev ?? []).map((x) => (x.id === updated.id ? updated : x)),
      );
    } catch {
      toast.error("Couldn't upvote.");
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-2 rounded-2xl border border-border bg-card p-3">
        <HelpCircle className="mt-2 h-4 w-4 shrink-0 text-primary" />
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && ask()}
          placeholder="Ask a question…"
          className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
        />
        <button
          type="button"
          onClick={ask}
          className="rounded-full bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground"
        >
          Ask
        </button>
      </div>

      {isPending && <div className="h-32 animate-pulse rounded-2xl bg-card" />}

      {questions?.map((q) => (
        <article key={q.id} className="flex gap-3 rounded-2xl border border-border bg-card p-4">
          <button
            type="button"
            onClick={() => upvote(q)}
            className={`flex h-fit flex-col items-center rounded-xl border px-2 py-1 text-xs font-semibold ${
              q.upvotedByMe ? "border-primary text-primary" : "border-border text-muted-foreground"
            }`}
            aria-label="Upvote question"
          >
            <ArrowBigUp className="h-4 w-4" />
            {q.upvotes}
          </button>
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex items-center gap-2">
              <Avatar user={q.author} size={28} />
              <p className="text-xs text-muted-foreground">@{q.author.username}</p>
            </div>
            <p className="text-sm text-foreground">{q.text}</p>
            {q.answer ? (
              <p className="rounded-xl bg-muted p-3 text-sm text-foreground">
                <span className="font-semibold text-primary">Answer · </span>
                {q.answer}
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">Awaiting an answer</p>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}
