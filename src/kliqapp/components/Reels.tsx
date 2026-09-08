import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Heart, MessageCircle, Music2, Play, Send, Volume2, VolumeX } from "lucide-react";
import type { KliqReel } from "../types";
import { kliqApi } from "../api";
import { Avatar } from "./Avatar";
import { compact } from "../lib/time";

const REELS_KEY = ["kliq365", "reels"];

export function Reels() {
  const queryClient = useQueryClient();
  const [muted, setMuted] = useState(true);
  const { data: reels, isPending } = useQuery({ queryKey: REELS_KEY, queryFn: () => kliqApi.getReels() });

  const like = async (reel: KliqReel) => {
    queryClient.setQueryData<KliqReel[]>(REELS_KEY, (prev) =>
      (prev ?? []).map((r) =>
        r.id === reel.id
          ? { ...r, likedByMe: !r.likedByMe, likesCount: r.likesCount + (r.likedByMe ? -1 : 1) }
          : r,
      ),
    );
    try {
      const updated = await kliqApi.toggleReelLike(reel.id);
      queryClient.setQueryData<KliqReel[]>(REELS_KEY, (prev) =>
        (prev ?? []).map((r) => (r.id === updated.id ? updated : r)),
      );
    } catch {
      void 0;
    }
  };

  if (isPending) {
    return (
      <div className="mx-auto h-[70vh] w-full max-w-sm animate-pulse rounded-3xl border border-border bg-card" />
    );
  }

  return (
    <div className="mx-auto w-full max-w-sm">
      <div className="mb-3 flex items-center justify-between">
        <h1 className="font-display text-xl font-bold text-foreground">Reels</h1>
        <button
          type="button"
          onClick={() => setMuted((m) => !m)}
          className="rounded-full border border-border p-2 text-muted-foreground hover:text-foreground"
          aria-label={muted ? "Unmute reels" : "Mute reels"}
        >
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
      </div>

      <div className="h-[calc(100vh-11rem)] snap-y snap-mandatory space-y-4 overflow-y-auto rounded-3xl">
        {reels?.map((reel) => (
          <ReelCard key={reel.id} reel={reel} muted={muted} onLike={() => void like(reel)} />
        ))}
      </div>
    </div>
  );
}

function ReelCard({
  reel,
  muted,
  onLike,
}: {
  reel: KliqReel;
  muted: boolean;
  onLike: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        if (entry.isIntersecting) {
          void el.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
        } else {
          el.pause();
          setPlaying(false);
        }
      },
      { threshold: 0.6 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const togglePlay = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) void el.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    else {
      el.pause();
      setPlaying(false);
    }
  };

  return (
    <div className="relative aspect-[9/16] w-full snap-start overflow-hidden rounded-3xl border border-border bg-black">
      <video
        ref={videoRef}
        src={reel.videoUrl}
        poster={reel.posterUrl}
        muted={muted}
        loop
        playsInline
        className="h-full w-full object-cover"
        onClick={togglePlay}
      />

      {!playing && (
        <button
          type="button"
          onClick={togglePlay}
          className="absolute inset-0 flex items-center justify-center bg-black/20"
          aria-label="Play reel"
        >
          <Play className="h-14 w-14 text-white/90" />
        </button>
      )}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-4 pr-16">
        <div className="pointer-events-auto flex items-center gap-2">
          <Avatar user={reel.author} size={34} />
          <span className="text-sm font-semibold text-white">{reel.author.displayName}</span>
        </div>
        <p className="mt-2 text-sm text-white/90">{reel.caption}</p>
        {reel.soundName && (
          <p className="mt-1.5 flex items-center gap-1.5 text-xs text-white/70">
            <Music2 className="h-3.5 w-3.5" />
            {reel.soundName}
          </p>
        )}
        <p className="mt-1 text-[11px] text-white/60">{compact(reel.viewsCount)} views</p>
      </div>

      <div className="absolute bottom-6 right-3 flex flex-col items-center gap-4">
        <button
          type="button"
          onClick={onLike}
          className="flex flex-col items-center text-white"
          aria-label={reel.likedByMe ? "Unlike reel" : "Like reel"}
        >
          <Heart
            className={`h-7 w-7 ${reel.likedByMe ? "fill-primary text-primary" : ""}`}
          />
          <span className="text-[11px]">{compact(reel.likesCount)}</span>
        </button>
        <div className="flex flex-col items-center text-white">
          <MessageCircle className="h-7 w-7" />
          <span className="text-[11px]">{compact(reel.commentsCount)}</span>
        </div>
        <div className="flex flex-col items-center text-white">
          <Send className="h-6 w-6" />
          <span className="text-[11px]">{compact(reel.sharesCount)}</span>
        </div>
      </div>
    </div>
  );
}
