import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Check,
  Gamepad2,
  Loader2,
  Send,
  Swords,
  Trophy,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { KliqGame, KliqGameChallenge } from "../types";
import { kliqApi } from "../api";
import { Avatar } from "./Avatar";

export const GAMES_KEY = ["kliq365", "games"];
export const GAME_LEADERBOARD_KEY = ["kliq365", "games", "leaderboard"];
export const GAME_CHALLENGES_KEY = ["kliq365", "games", "challenges"];

const FALLBACK_CATEGORIES = ["All"];

function GameCard({ game, onOpen }: { game: KliqGame; onOpen: (g: KliqGame) => void }) {
  return (
    <button
      type="button"
      onClick={() => onOpen(game)}
      className="group overflow-hidden rounded-2xl border border-border bg-card text-left transition-colors hover:border-primary/50"
    >
      <div className="relative h-28 w-full bg-muted">
        {game.coverUrl ? (
          <img
            src={game.coverUrl}
            alt={game.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <Gamepad2 className="h-8 w-8 text-muted-foreground" />
          </div>
        )}
        <span className="absolute left-2 top-2 rounded-full bg-black/50 px-2 py-0.5 text-xs font-medium text-white">
          {game.category}
        </span>
      </div>
      <div className="p-3">
        <h3 className="truncate font-semibold text-foreground">{game.title}</h3>
        <p className="text-xs text-muted-foreground">Play · leaderboard · challenges</p>
      </div>
    </button>
  );
}

function ChallengeRow({
  challenge,
  kind,
  onAccept,
  onDecline,
  pending,
}: {
  challenge: KliqGameChallenge;
  kind: "incoming" | "outgoing";
  onAccept?: (id: string) => void;
  onDecline?: (id: string) => void;
  pending?: boolean;
}) {
  const other = kind === "incoming" ? challenge.from : challenge.to;
  return (
    <li className="flex items-center gap-2 rounded-xl border border-border bg-background p-2">
      <Avatar user={other} size={28} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm text-foreground">
          {kind === "incoming" ? "From" : "To"} @{other.username || other.displayName}
        </p>
        <p className="text-xs capitalize text-muted-foreground">
          {challenge.gameTitle} · {challenge.status}
        </p>
      </div>
      {kind === "incoming" && challenge.status === "pending" ? (
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onAccept?.(challenge.id)}
            disabled={pending}
            className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60"
          >
            <Check className="h-3.5 w-3.5" /> Accept
          </button>
          <button
            type="button"
            onClick={() => onDecline?.(challenge.id)}
            disabled={pending}
            className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-foreground hover:bg-muted/70 disabled:opacity-60"
          >
            <X className="h-3.5 w-3.5" /> Decline
          </button>
        </div>
      ) : null}
    </li>
  );
}

function GameRoom({
  game,
  onBack,
  onOpenProfile,
}: {
  game: KliqGame;
  onBack: () => void;
  onOpenProfile?: (username: string) => void;
}) {
  const queryClient = useQueryClient();
  const [scoreInput, setScoreInput] = useState("");
  const [challengeTo, setChallengeTo] = useState("");

  const { data: leaderboard, isLoading: lbLoading } = useQuery({
    queryKey: [...GAME_LEADERBOARD_KEY, game.slug],
    queryFn: () => kliqApi.getGameLeaderboard(game.slug),
  });

  const { data: challenges } = useQuery({
    queryKey: GAME_CHALLENGES_KEY,
    queryFn: () => kliqApi.getGameChallenges(),
  });

  const { data: users } = useQuery({
    queryKey: ["kliq365", "users"],
    queryFn: () => kliqApi.getUsers(),
  });

  const incomingForGame = (challenges?.incoming ?? []).filter((c) => c.slug === game.slug);
  const outgoingForGame = (challenges?.outgoing ?? []).filter((c) => c.slug === game.slug);

  const submitScore = useMutation({
    mutationFn: (score: number) => kliqApi.submitGameScore(game.slug, score),
    onSuccess: (res) => {
      toast.success(`Personal best ${res.personalBest} · rank #${res.rank}`);
      setScoreInput("");
      queryClient.invalidateQueries({ queryKey: [...GAME_LEADERBOARD_KEY, game.slug] });
    },
    onError: (e: unknown) =>
      toast.error(e instanceof Error ? e.message : "Could not submit score"),
  });

  const sendChallenge = useMutation({
    mutationFn: (toUsername: string) => kliqApi.sendGameChallenge(game.slug, toUsername),
    onSuccess: (c) => {
      toast.success(`Challenge sent to @${c.to.username}`);
      setChallengeTo("");
      queryClient.invalidateQueries({ queryKey: GAME_CHALLENGES_KEY });
    },
    onError: (e: unknown) =>
      toast.error(e instanceof Error ? e.message : "Could not send challenge"),
  });

  const respond = useMutation({
    mutationFn: ({ id, action }: { id: string; action: "accept" | "decline" }) =>
      action === "accept"
        ? kliqApi.acceptGameChallenge(id)
        : kliqApi.declineGameChallenge(id),
    onSuccess: (c) => {
      toast.success(`Challenge ${c.status}`);
      queryClient.invalidateQueries({ queryKey: GAME_CHALLENGES_KEY });
    },
    onError: (e: unknown) =>
      toast.error(e instanceof Error ? e.message : "Could not update challenge"),
  });

  const submit = (ev: React.FormEvent) => {
    ev.preventDefault();
    const n = Number(scoreInput);
    if (!Number.isFinite(n) || n < 0) {
      toast.error("Enter a valid non-negative score.");
      return;
    }
    submitScore.mutate(n);
  };

  const send = (ev: React.FormEvent) => {
    ev.preventDefault();
    const uname = challengeTo.trim().replace(/^@/, "");
    if (!uname) {
      toast.error("Pick a user to challenge.");
      return;
    }
    sendChallenge.mutate(uname);
  };

  return (
    <div className="flex flex-col gap-4">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex w-fit items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> All games
      </button>

      <div className="flex items-center gap-3">
        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-muted">
          {game.coverUrl ? (
            <img src={game.coverUrl} alt={game.title} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <Gamepad2 className="h-7 w-7 text-muted-foreground" />
            </div>
          )}
        </div>
        <div>
          <h2 className="text-xl font-bold text-foreground">{game.title}</h2>
          <p className="text-sm text-muted-foreground">{game.category}</p>
        </div>
      </div>

      {/* Personal best + submit score */}
      <div className="rounded-2xl border border-border bg-card p-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-sm font-semibold text-foreground">Your personal best</span>
          <span className="text-lg font-bold text-primary">
            {leaderboard?.me ? leaderboard.me.score : 0}
            {leaderboard?.me ? (
              <span className="ml-2 text-xs font-medium text-muted-foreground">
                rank #{leaderboard.me.rank}
              </span>
            ) : null}
          </span>
        </div>
        <form onSubmit={submit} className="flex gap-2">
          <input
            type="number"
            min={0}
            value={scoreInput}
            onChange={(e) => setScoreInput(e.target.value)}
            placeholder="Submit a score"
            className="flex-1 rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
          <button
            type="submit"
            disabled={submitScore.isPending}
            className="inline-flex items-center gap-1 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60"
          >
            {submitScore.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Submit"}
          </button>
        </form>
      </div>

      {/* Leaderboard */}
      <div className="rounded-2xl border border-border bg-card p-4">
        <div className="mb-3 flex items-center gap-2 text-foreground">
          <Trophy className="h-4 w-4 text-primary" />
          <h3 className="font-semibold">Leaderboard</h3>
        </div>
        {lbLoading ? (
          <div className="flex items-center justify-center py-8 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
          </div>
        ) : (leaderboard?.entries ?? []).length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No scores yet. Be the first to submit.
          </p>
        ) : (
          <ul className="flex flex-col gap-1">
            {(leaderboard?.entries ?? []).map((e) => (
              <li
                key={e.userId + e.rank}
                className={`flex items-center gap-2 rounded-xl px-2 py-1.5 ${
                  e.isMe ? "bg-primary/10 ring-1 ring-primary/40" : ""
                }`}
              >
                <span className="w-6 text-center text-sm font-bold text-muted-foreground">
                  {e.rank}
                </span>
                <button
                  type="button"
                  onClick={() => onOpenProfile?.(e.username)}
                  className="flex min-w-0 flex-1 items-center gap-2"
                >
                  <Avatar
                    user={{ id: e.userId, username: e.username, displayName: e.displayName, avatarUrl: e.avatarUrl }}
                    size={24}
                  />
                  <span className="truncate text-sm text-foreground">
                    {e.displayName || e.username}
                    {e.isMe ? <span className="ml-1 text-xs text-primary">(you)</span> : null}
                  </span>
                </button>
                <span className="text-sm font-semibold text-foreground">{e.score}</span>
              </li>
            ))}
            {leaderboard?.me && !leaderboard.entries.some((e) => e.isMe) ? (
              <li className="mt-1 flex items-center gap-2 rounded-xl bg-primary/10 px-2 py-1.5 ring-1 ring-primary/40">
                <span className="w-6 text-center text-sm font-bold text-muted-foreground">
                  {leaderboard.me.rank}
                </span>
                <span className="flex-1 truncate text-sm text-foreground">
                  {leaderboard.me.displayName || leaderboard.me.username}
                  <span className="ml-1 text-xs text-primary">(you)</span>
                </span>
                <span className="text-sm font-semibold text-foreground">{leaderboard.me.score}</span>
              </li>
            ) : null}
          </ul>
        )}
      </div>

      {/* Challenges */}
      <div className="rounded-2xl border border-border bg-card p-4">
        <div className="mb-3 flex items-center gap-2 text-foreground">
          <Swords className="h-4 w-4 text-primary" />
          <h3 className="font-semibold">Friend challenges</h3>
        </div>

        <form onSubmit={send} className="mb-4 flex gap-2">
          <input
            list="kliq365-users"
            value={challengeTo}
            onChange={(e) => setChallengeTo(e.target.value)}
            placeholder="Challenge @username"
            className="flex-1 rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
          <datalist id="kliq365-users">
            {(users ?? []).map((u) => (
              <option key={u.id} value={u.username}>
                {u.displayName}
              </option>
            ))}
          </datalist>
          <button
            type="submit"
            disabled={sendChallenge.isPending}
            className="inline-flex items-center gap-1 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60"
          >
            {sendChallenge.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                <Send className="h-4 w-4" /> Send
              </>
            )}
          </button>
        </form>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Incoming
            </p>
            {incomingForGame.length === 0 ? (
              <p className="text-sm text-muted-foreground">No incoming challenges.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {incomingForGame.map((c) => (
                  <ChallengeRow
                    key={c.id}
                    challenge={c}
                    kind="incoming"
                    pending={respond.isPending}
                    onAccept={(id) => respond.mutate({ id, action: "accept" })}
                    onDecline={(id) => respond.mutate({ id, action: "decline" })}
                  />
                ))}
              </ul>
            )}
          </div>
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Outgoing
            </p>
            {outgoingForGame.length === 0 ? (
              <p className="text-sm text-muted-foreground">No outgoing challenges.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {outgoingForGame.map((c) => (
                  <ChallengeRow key={c.id} challenge={c} kind="outgoing" />
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function Games({
  onOpenProfile,
}: {
  onOpenProfile?: (username: string) => void;
}) {
  const [category, setCategory] = useState("All");
  const [selected, setSelected] = useState<KliqGame | null>(null);

  const { data: games, isLoading } = useQuery({
    queryKey: [...GAMES_KEY, category],
    queryFn: () => kliqApi.getGames(category),
  });

  const { data: allGames } = useQuery({
    queryKey: [...GAMES_KEY, "All"],
    queryFn: () => kliqApi.getGames("All"),
  });

  const categories = useMemo(() => {
    const set = new Set<string>(FALLBACK_CATEGORIES);
    (allGames ?? []).forEach((g) => g.category && set.add(g.category));
    return Array.from(set);
  }, [allGames]);

  if (selected) {
    return (
      <GameRoom
        game={selected}
        onBack={() => setSelected(null)}
        {...(onOpenProfile ? { onOpenProfile } : {})}
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2 text-foreground">
        <Gamepad2 className="h-5 w-5 text-primary" />
        <h2 className="text-lg font-semibold">Games</h2>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
              category === cat
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:bg-muted/70"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-16 text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      ) : (games ?? []).length === 0 ? (
        <p className="py-16 text-center text-sm text-muted-foreground">
          No games in {category} yet.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {(games ?? []).map((g) => (
            <GameCard key={g.id} game={g} onOpen={setSelected} />
          ))}
        </div>
      )}
    </div>
  );
}

export default Games;
