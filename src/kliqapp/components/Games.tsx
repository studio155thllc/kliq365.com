import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, Crown, Gamepad2, Swords, Trophy } from "lucide-react";
import { toast } from "sonner";
import type { KliqGame } from "../types";
import { kliqApi } from "../api";
import { Avatar } from "./Avatar";

const CATEGORIES = ["All", "Rhythm", "Arcade", "Puzzle"];

const compact = (n: number) =>
  n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : `${n}`;

export function Games() {
  const [category, setCategory] = useState("All");
  const [open, setOpen] = useState<KliqGame | null>(null);

  const { data: games, isPending } = useQuery({
    queryKey: ["kliq365", "games", category],
    queryFn: () => kliqApi.getGames(category),
  });

  if (open) return <GameRoom game={open} onBack={() => setOpen(null)} />;

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5">
      <div>
        <h1 className="font-display text-xl font-bold text-foreground">Games</h1>
        <p className="text-sm text-muted-foreground">
          Play, climb the board, and call out your friends.
        </p>
      </div>

      <ChallengesRow />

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
            <div key={i} className="h-64 animate-pulse rounded-2xl bg-card" />
          ))}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {games?.map((g) => (
          <article
            key={g.id}
            className="group overflow-hidden rounded-2xl border border-border bg-card"
          >
            <button type="button" onClick={() => setOpen(g)} className="block w-full text-left">
              <div className="relative h-40">
                <img
                  src={g.coverUrl}
                  alt={`${g.title} cover art`}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <div className="media-scrim absolute inset-0" />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-4">
                  <div>
                    <h2 className="font-display text-lg font-bold text-on-media">{g.title}</h2>
                    <p className="text-on-media text-xs opacity-80">
                      {g.category} · {compact(g.playersCount)} playing
                    </p>
                  </div>
                  {g.myBestScore != null && (
                    <span className="rounded-full bg-background/70 px-2.5 py-1 text-xs font-semibold text-on-media backdrop-blur">
                      Best {compact(g.myBestScore)}
                    </span>
                  )}
                </div>
              </div>
              <p className="line-clamp-2 p-4 text-sm text-muted-foreground">{g.description}</p>
            </button>
          </article>
        ))}
      </div>
    </div>
  );
}

/* ---------------- Challenges ---------------- */

function ChallengesRow() {
  const queryClient = useQueryClient();
  const { data: challenges } = useQuery({
    queryKey: ["kliq365", "games", "challenges"],
    queryFn: () => kliqApi.getChallenges(),
  });

  const respond = async (id: string, accept: boolean) => {
    try {
      await kliqApi.respondChallenge(id, accept);
      queryClient.invalidateQueries({ queryKey: ["kliq365", "games", "challenges"] });
      toast.success(accept ? "Challenge accepted — good luck" : "Challenge declined");
    } catch {
      toast.error("Couldn't respond — try again.");
    }
  };

  const incoming = challenges?.filter((c) => c.status === "pending" && c.to.username === "you");
  if (!incoming?.length) return null;

  return (
    <div className="space-y-2">
      {incoming.map((c) => (
        <div
          key={c.id}
          className="flex items-center gap-3 rounded-2xl border border-primary/40 bg-primary/5 p-3"
        >
          <Swords className="h-5 w-5 shrink-0 text-primary" />
          <p className="min-w-0 flex-1 text-sm text-foreground">
            <span className="font-semibold">{c.from.displayName}</span> challenged you on{" "}
            <span className="font-semibold">{c.game.title}</span>
            {c.fromScore != null && (
              <span className="text-muted-foreground"> — beat {compact(c.fromScore)}</span>
            )}
          </p>
          <button
            type="button"
            onClick={() => respond(c.id, true)}
            className="brand-gradient rounded-full px-3.5 py-1.5 text-xs font-semibold text-primary-foreground"
          >
            Accept
          </button>
          <button
            type="button"
            onClick={() => respond(c.id, false)}
            className="rounded-full border border-border px-3.5 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            Decline
          </button>
        </div>
      ))}
    </div>
  );
}

/* ---------------- Game room: leaderboard + challenge ---------------- */

function GameRoom({ game, onBack }: { game: KliqGame; onBack: () => void }) {
  const queryClient = useQueryClient();
  const [challengeName, setChallengeName] = useState("");

  const { data: board, isPending } = useQuery({
    queryKey: ["kliq365", "games", game.slug, "leaderboard"],
    queryFn: () => kliqApi.getLeaderboard(game.slug),
  });

  const challenge = async () => {
    const username = challengeName.trim().replace(/^@/, "");
    if (!username) return;
    try {
      await kliqApi.sendChallenge(game.slug, username);
      setChallengeName("");
      queryClient.invalidateQueries({ queryKey: ["kliq365", "games", "challenges"] });
      toast.success(`Challenge sent to @${username}`);
    } catch {
      toast.error("Couldn't send the challenge — try again.");
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ChevronLeft className="h-4 w-4" /> All games
      </button>

      <div className="relative h-52 overflow-hidden rounded-2xl border border-border">
        <img src={game.coverUrl} alt="" className="h-full w-full object-cover" />
        <div className="media-scrim absolute inset-0" />
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between p-5">
          <div>
            <h1 className="font-display text-2xl font-bold text-on-media">{game.title}</h1>
            <p className="text-on-media text-sm opacity-80">{game.description}</p>
          </div>
          <button
            type="button"
            onClick={() => toast.info(`${game.title} opens in the full Kliq365 app.`)}
            className="brand-gradient flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-primary-foreground"
          >
            <Gamepad2 className="h-4 w-4" /> Play
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="rounded-2xl border border-border bg-card p-4">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Trophy className="h-4 w-4 text-primary" /> Leaderboard
          </h2>
          {isPending && <div className="mt-3 h-40 animate-pulse rounded-xl bg-muted" />}
          <ol className="mt-3 space-y-1">
            {board?.map((e) => (
              <li
                key={e.rank}
                className={`flex items-center gap-3 rounded-xl px-2.5 py-2 ${
                  e.me ? "bg-primary/10" : ""
                }`}
              >
                <span
                  className={`w-6 text-center text-sm font-bold ${
                    e.rank === 1 ? "text-primary" : "text-muted-foreground"
                  }`}
                >
                  {e.rank === 1 ? <Crown className="mx-auto h-4 w-4" /> : e.rank}
                </span>
                <Avatar user={e.user} size={32} />
                <span
                  className={`min-w-0 flex-1 truncate text-sm ${
                    e.me ? "font-semibold text-primary" : "text-foreground"
                  }`}
                >
                  {e.user.displayName}
                </span>
                <span className="text-sm font-semibold tabular-nums text-foreground">
                  {e.score.toLocaleString()}
                </span>
              </li>
            ))}
          </ol>
          {!isPending && !board?.length && (
            <p className="mt-3 text-sm text-muted-foreground">
              No scores yet — be the first on the board.
            </p>
          )}
        </section>

        <section className="h-fit rounded-2xl border border-border bg-card p-4">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Swords className="h-4 w-4 text-primary" /> Challenge a friend
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            They get a notification; highest score in 24h wins.
          </p>
          <div className="mt-3 flex gap-2">
            <input
              value={challengeName}
              onChange={(e) => setChallengeName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && challenge()}
              placeholder="@username"
              className="flex-1 rounded-full border border-border bg-background px-4 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-primary"
            />
            <button
              type="button"
              onClick={challenge}
              className="brand-gradient rounded-full px-4 py-2 text-sm font-semibold text-primary-foreground"
            >
              Send
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
