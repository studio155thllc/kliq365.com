import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Check,
  Headphones,
  Loader2,
  Pause,
  Play,
  Plus,
  Radio as RadioIcon,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { KliqRadioStation, NewRadioStationInput } from "../types";
import { kliqApi } from "../api";
import { Avatar } from "./Avatar";

export const RADIO_STATIONS_KEY = ["kliq365", "radio", "stations"];

const FALLBACK_GENRES = [
  "All",
  "Hip-Hop",
  "Pop",
  "Rock",
  "Electronic",
  "Jazz",
  "Lo-Fi",
  "Talk",
];

const HEARTBEAT_MS = 30_000;

function formatCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

/** A stable per-device id so anonymous listeners still count toward `listeners`. */
function getAnonId(): string {
  try {
    const key = "kliq365-radio-anon";
    let id = localStorage.getItem(key);
    if (!id) {
      id =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `anon-${Math.random().toString(36).slice(2)}`;
      localStorage.setItem(key, id);
    }
    return id;
  } catch {
    return "anon-fallback";
  }
}

const EMPTY_FORM: NewRadioStationInput = {
  name: "",
  genre: "",
  description: "",
  coverUrl: "",
  streamUrl: "",
};

export function Radio({
  onOpenProfile,
}: {
  onOpenProfile?: (username: string) => void;
}) {
  const queryClient = useQueryClient();
  const [genre, setGenre] = useState("All");
  const [pendingFollow, setPendingFollow] = useState<string | null>(null);
  const [playing, setPlaying] = useState<KliqRadioStation | null>(null);
  const [paused, setPaused] = useState(false);
  const [liveListeners, setLiveListeners] = useState(0);
  const [audioErr, setAudioErr] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState<NewRadioStationInput>(EMPTY_FORM);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const anonIdRef = useRef<string>(getAnonId());

  const { data: stations, isLoading } = useQuery({
    queryKey: [...RADIO_STATIONS_KEY, genre],
    queryFn: () => kliqApi.getRadioStations(genre),
  });

  const genres = useMemo(() => {
    const set = new Set<string>(FALLBACK_GENRES);
    (stations ?? []).forEach((s) => s.genre && set.add(s.genre));
    return Array.from(set);
  }, [stations]);

  // Heartbeat loop: fires on play and every 30s while a station is playing.
  useEffect(() => {
    if (!playing) return;
    let cancelled = false;
    const beat = async () => {
      try {
        const listeners = await kliqApi.radioHeartbeat(playing.id, anonIdRef.current);
        if (!cancelled) setLiveListeners(listeners);
      } catch {
        /* transient network error — the next beat will retry */
      }
    };
    beat();
    const interval = setInterval(beat, HEARTBEAT_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [playing]);

  const playStation = (station: KliqRadioStation) => {
    if (!station.streamUrl) {
      toast.error("This station has no stream yet.");
      return;
    }
    setAudioErr(null);
    setLiveListeners(station.listeners);
    setPlaying(station);
    setPaused(false);
    // Wait for the <audio> src to update before calling play().
    requestAnimationFrame(() => {
      const el = audioRef.current;
      if (!el) return;
      el.play().catch((e: unknown) => {
        setAudioErr(e instanceof Error ? e.message : "Playback blocked or failed");
      });
    });
  };

  const togglePlayback = () => {
    const el = audioRef.current;
    if (!el || !playing) return;
    if (paused) {
      el.play().catch(() => {});
      setPaused(false);
    } else {
      el.pause();
      setPaused(true);
    }
  };

  const stopStation = () => {
    const el = audioRef.current;
    if (el) el.pause();
    setPlaying(null);
    setPaused(false);
  };

  const toggleFollow = async (station: KliqRadioStation) => {
    setPendingFollow(station.id);
    const patch = (list: KliqRadioStation[] | undefined) =>
      (list ?? []).map((s) =>
        s.id === station.id
          ? {
              ...s,
              following: !s.following,
              followersCount: s.followersCount + (s.following ? -1 : 1),
            }
          : s,
      );
    queryClient.setQueriesData<KliqRadioStation[]>({ queryKey: RADIO_STATIONS_KEY }, patch);
    try {
      const res = await kliqApi.toggleRadioFollow(station.id);
      queryClient.setQueriesData<KliqRadioStation[]>({ queryKey: RADIO_STATIONS_KEY }, (list) =>
        (list ?? []).map((s) =>
          s.id === station.id
            ? { ...s, following: res.following, followersCount: res.followersCount }
            : s,
        ),
      );
      toast.success(res.following ? `Following ${station.name}` : `Unfollowed ${station.name}`);
    } catch {
      queryClient.setQueriesData<KliqRadioStation[]>({ queryKey: RADIO_STATIONS_KEY }, patch);
      toast.error("Something went wrong. Try again.");
    } finally {
      setPendingFollow(null);
    }
  };

  const createStation = useMutation({
    mutationFn: (input: NewRadioStationInput) => kliqApi.createRadioStation(input),
    onSuccess: (station) => {
      toast.success(`Station "${station.name}" is live`);
      setShowCreate(false);
      setForm(EMPTY_FORM);
      queryClient.invalidateQueries({ queryKey: RADIO_STATIONS_KEY });
    },
    onError: (e: unknown) => {
      toast.error(e instanceof Error ? e.message : "Could not create station");
    },
  });

  const submitCreate = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!form.name.trim() || !form.genre.trim() || !form.streamUrl.trim()) {
      toast.error("Name, genre, and stream URL are required.");
      return;
    }
    createStation.mutate({
      name: form.name.trim(),
      genre: form.genre.trim(),
      description: form.description?.trim() || undefined,
      coverUrl: form.coverUrl?.trim() || undefined,
      streamUrl: form.streamUrl.trim(),
    });
  };

  return (
    <div className="flex flex-col gap-4 pb-28">
      {/* Header + create */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-foreground">
          <RadioIcon className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-semibold">KliqRadio</h2>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-1 rounded-full bg-primary px-3.5 py-1.5 text-sm font-semibold text-primary-foreground hover:opacity-90"
        >
          <Plus className="h-4 w-4" /> New station
        </button>
      </div>

      {/* Create form */}
      {showCreate && (
        <form
          onSubmit={submitCreate}
          className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Station name"
              className="rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
            <input
              value={form.genre}
              onChange={(e) => setForm((f) => ({ ...f, genre: e.target.value }))}
              placeholder="Genre (e.g. Lo-Fi)"
              className="rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>
          <input
            value={form.streamUrl}
            onChange={(e) => setForm((f) => ({ ...f, streamUrl: e.target.value }))}
            placeholder="Stream URL (https://… creator-owned/licensed audio)"
            className="rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
          <input
            value={form.coverUrl}
            onChange={(e) => setForm((f) => ({ ...f, coverUrl: e.target.value }))}
            placeholder="Cover image URL (optional)"
            className="rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
          <textarea
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            placeholder="Description (optional)"
            rows={2}
            className="rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
          <p className="text-xs text-muted-foreground">
            Only stream audio you own or have licensed. KliqRadio plays the station&apos;s stream
            URL directly.
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="rounded-full bg-muted px-4 py-1.5 text-sm font-medium text-foreground hover:bg-muted/70"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createStation.isPending}
              className="inline-flex items-center gap-1 rounded-full bg-primary px-4 py-1.5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60"
            >
              {createStation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Create station"
              )}
            </button>
          </div>
        </form>
      )}

      {/* Genre filter */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {genres.map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => setGenre(g)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
              genre === g
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:bg-muted/70"
            }`}
          >
            {g}
          </button>
        ))}
      </div>

      {/* Directory */}
      {isLoading ? (
        <div className="flex items-center justify-center py-16 text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      ) : (stations ?? []).length === 0 ? (
        <div className="py-16 text-center text-sm text-muted-foreground">
          No stations in {genre} yet. Create the first one.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {(stations ?? []).map((s) => {
            const isPlaying = playing?.id === s.id;
            return (
              <article
                key={s.id}
                className="overflow-hidden rounded-2xl border border-border bg-card"
              >
                <div className="relative h-28 w-full bg-muted">
                  {s.coverUrl ? (
                    <img
                      src={s.coverUrl}
                      alt={s.name}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <RadioIcon className="h-8 w-8 text-muted-foreground" />
                    </div>
                  )}
                  <span className="absolute left-2 top-2 rounded-full bg-black/50 px-2 py-0.5 text-xs font-medium text-white">
                    {s.genre}
                  </span>
                  <span className="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-black/50 px-2 py-0.5 text-xs font-medium text-white">
                    <Headphones className="h-3 w-3" />
                    {formatCount(isPlaying ? liveListeners : s.listeners)}
                  </span>
                </div>

                <div className="flex flex-col gap-2 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate font-semibold text-foreground">{s.name}</h3>
                      <p className="line-clamp-2 text-xs text-muted-foreground">
                        {s.description || "No description"}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleFollow(s)}
                      disabled={pendingFollow === s.id}
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-sm font-semibold transition-colors disabled:opacity-60 ${
                        s.following
                          ? "bg-muted text-foreground hover:bg-muted/70"
                          : "bg-primary text-primary-foreground hover:opacity-90"
                      }`}
                    >
                      {pendingFollow === s.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : s.following ? (
                        <>
                          <Check className="h-4 w-4" /> Following
                        </>
                      ) : (
                        <>
                          <Plus className="h-4 w-4" /> Follow
                        </>
                      )}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenProfile?.(s.owner.username)}
                      className="flex min-w-0 items-center gap-2"
                      title={s.owner.displayName}
                    >
                      <Avatar user={s.owner} size={24} />
                      <span className="truncate text-xs text-muted-foreground">
                        {s.owner.displayName || s.owner.username}
                      </span>
                    </button>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" />
                        {formatCount(s.followersCount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => (isPlaying ? togglePlayback() : playStation(s))}
                        className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90"
                      >
                        {isPlaying && !paused ? (
                          <>
                            <Pause className="h-3.5 w-3.5" /> Pause
                          </>
                        ) : (
                          <>
                            <Play className="h-3.5 w-3.5" /> Play
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Persistent now-playing bar */}
      <audio
        ref={audioRef}
        src={playing?.streamUrl}
        onPause={() => setPaused(true)}
        onPlay={() => setPaused(false)}
        onError={() => setAudioErr("This stream could not be played.")}
        className="hidden"
      />
      {playing && (
        <div className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-card/95 backdrop-blur">
          <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
              {playing.coverUrl ? (
                <img src={playing.coverUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                <RadioIcon className="h-6 w-6 text-muted-foreground" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-foreground">{playing.name}</p>
              <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">
                <Headphones className="h-3 w-3" />
                {formatCount(liveListeners)} listening now
                {audioErr ? <span className="ml-2 text-destructive">· {audioErr}</span> : null}
              </p>
            </div>
            <button
              type="button"
              onClick={togglePlayback}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground hover:opacity-90"
              aria-label={paused ? "Play" : "Pause"}
            >
              {paused ? <Play className="h-5 w-5" /> : <Pause className="h-5 w-5" />}
            </button>
            <button
              type="button"
              onClick={stopStation}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-muted text-foreground hover:bg-muted/70"
              aria-label="Stop"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default Radio;
