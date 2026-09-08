import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Play, Heart, MessageCircle, Upload, Check, ArrowLeft, Eye, Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { KliqVideo, KliqVideoComment } from "@/types/kliq";
import {
  getVideos,
  getVideo,
  createVideo,
  uploadFileToHost,
  likeVideo,
  getVideoComments,
  addVideoComment,
  subscribeChannel,
} from "@/api/kliqApi";
import { Avatar } from "./Avatar";

export const VIDEOS_KEY = ["kliq365", "videos"];

function fmtViews(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M views`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K views`;
  return `${n} view${n === 1 ? "" : "s"}`;
}

function fmtDuration(sec: number): string {
  if (!sec) return "";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

function VideoThumb({ video, onOpen }: { video: KliqVideo; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} className="group flex flex-col gap-2 text-left">
      <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-muted">
        {video.thumbnailUrl ? (
          <img src={video.thumbnailUrl} alt={video.title} className="h-full w-full object-cover" loading="lazy" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-muted-foreground">
            <Play className="h-8 w-8" />
          </div>
        )}
        {video.durationSec > 0 && (
          <span className="absolute bottom-1.5 right-1.5 rounded bg-black/80 px-1.5 py-0.5 text-xs font-medium text-white">
            {fmtDuration(video.durationSec)}
          </span>
        )}
      </div>
      <div className="flex gap-2">
        <Avatar user={{ id: video.channel.username, username: video.channel.username, displayName: video.channel.displayName, avatarUrl: video.channel.avatarUrl }} size={32} />
        <div className="min-w-0">
          <p className="line-clamp-2 text-sm font-semibold text-foreground">{video.title}</p>
          <p className="truncate text-xs text-muted-foreground">{video.channel.displayName}</p>
          <p className="truncate text-xs text-muted-foreground">{fmtViews(video.views)}</p>
        </div>
      </div>
    </button>
  );
}

function WatchView({ videoId, onBack }: { videoId: string; onBack: () => void }) {
  const queryClient = useQueryClient();
  const { data: video } = useQuery({ queryKey: [...VIDEOS_KEY, videoId], queryFn: () => getVideo(videoId) });
  const { data: comments } = useQuery({ queryKey: [...VIDEOS_KEY, videoId, "comments"], queryFn: () => getVideoComments(videoId) });
  const [commentText, setCommentText] = useState("");
  const [busy, setBusy] = useState(false);

  if (!video) {
    return (
      <div className="flex items-center justify-center py-20 text-muted-foreground">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  const toggleLike = async () => {
    try {
      const r = await likeVideo(videoId);
      queryClient.setQueryData<KliqVideo>([...VIDEOS_KEY, videoId], (prev) =>
        prev ? { ...prev, likedByMe: r.liked, likesCount: r.likesCount } : prev,
      );
    } catch {
      toast.error("Couldn't update like");
    }
  };

  const toggleSubscribe = async () => {
    try {
      const r = await subscribeChannel(video.channel.username);
      queryClient.setQueryData<KliqVideo>([...VIDEOS_KEY, videoId], (prev) =>
        prev ? { ...prev, channel: { ...prev.channel, subscribed: r.subscribed, subscriberCount: r.subscriberCount } } : prev,
      );
    } catch {
      toast.error("Couldn't update subscription");
    }
  };

  const submitComment = async () => {
    const text = commentText.trim();
    if (!text) return;
    setBusy(true);
    try {
      const c = await addVideoComment(videoId, text);
      queryClient.setQueryData<KliqVideoComment[]>([...VIDEOS_KEY, videoId, "comments"], (prev) => [...(prev ?? []), c]);
      setCommentText("");
    } catch {
      toast.error("Couldn't post comment");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <button type="button" onClick={onBack} className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Back
      </button>

      <div className="aspect-video w-full overflow-hidden rounded-xl bg-black">
        <video
          key={video.id}
          controls
          poster={video.thumbnailUrl ?? undefined}
          src={video.hlsUrl ?? undefined}
          className="h-full w-full"
        />
      </div>

      <h1 className="text-lg font-semibold text-foreground">{video.title}</h1>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Avatar user={{ id: video.channel.username, username: video.channel.username, displayName: video.channel.displayName, avatarUrl: video.channel.avatarUrl }} size={40} />
          <div>
            <p className="text-sm font-semibold text-foreground">{video.channel.displayName}</p>
            <p className="text-xs text-muted-foreground">{video.channel.subscriberCount} subscribers</p>
          </div>
          <button
            type="button"
            onClick={toggleSubscribe}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold ${
              video.channel.subscribed ? "bg-muted text-foreground" : "bg-primary text-primary-foreground"
            }`}
          >
            {video.channel.subscribed ? "Subscribed" : "Subscribe"}
          </button>
        </div>
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1"><Eye className="h-4 w-4" />{fmtViews(video.views)}</span>
          <button type="button" onClick={toggleLike} className={`inline-flex items-center gap-1 ${video.likedByMe ? "text-primary" : "hover:text-foreground"}`}>
            <Heart className={`h-4 w-4 ${video.likedByMe ? "fill-current" : ""}`} /> {video.likesCount}
          </button>
        </div>
      </div>

      {video.description && <p className="whitespace-pre-wrap rounded-xl bg-muted p-3 text-sm text-foreground">{video.description}</p>}

      <div className="flex flex-col gap-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <MessageCircle className="h-4 w-4" /> {(comments ?? []).length} comments
        </h2>
        <div className="flex gap-2">
          <input
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submitComment()}
            placeholder="Add a comment…"
            className="flex-1 rounded-full border border-border bg-background px-4 py-2 text-sm"
          />
          <button type="button" onClick={submitComment} disabled={busy} className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60">
            Post
          </button>
        </div>
        {(comments ?? []).map((c) => (
          <div key={c.id} className="flex gap-2">
            <Avatar user={c.author} size={28} />
            <div>
              <p className="text-xs font-semibold text-foreground">{c.author.displayName}</p>
              <p className="text-sm text-foreground">{c.text}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function UploadBox() {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [pct, setPct] = useState<number | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const submit = async () => {
    if (!title.trim() || !file) {
      toast.error("Add a title and choose a video file");
      return;
    }
    setNote(null);
    try {
      const res = await createVideo({ title: title.trim() });
      if (!res.uploadUrl) {
        setNote("Video uploads require the video host (Mux) to be configured on the API (MUX_TOKEN_ID / MUX_TOKEN_SECRET).");
        return;
      }
      setPct(0);
      await uploadFileToHost(res.uploadUrl, file, setPct);
      setPct(100);
      toast.success("Uploaded — processing. It'll appear once the host finishes transcoding.");
      setTitle("");
      setFile(null);
      queryClient.invalidateQueries({ queryKey: VIDEOS_KEY });
    } catch {
      toast.error("Upload failed");
    } finally {
      setTimeout(() => setPct(null), 1200);
    }
  };

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <Upload className="h-4 w-4" /> Upload a video
      </h2>
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Video title"
        className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
      />
      <input type="file" accept="video/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="text-sm text-muted-foreground" />
      {pct !== null && (
        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
          <div className="h-full bg-primary transition-all" style={{ width: `${pct}%` }} />
        </div>
      )}
      {note && <p className="text-xs text-muted-foreground">{note}</p>}
      <button type="button" onClick={submit} className="inline-flex w-fit items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
        {pct !== null ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
        {pct !== null ? "Uploading…" : "Upload"}
      </button>
    </div>
  );
}

export function KliqTube() {
  const [watching, setWatching] = useState<string | null>(null);
  const { data: videos, isLoading } = useQuery({ queryKey: VIDEOS_KEY, queryFn: getVideos });

  if (watching) return <WatchView videoId={watching} onBack={() => setWatching(null)} />;

  return (
    <div className="flex flex-col gap-5">
      <UploadBox />
      {isLoading ? (
        <div className="flex items-center justify-center py-16 text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      ) : (videos ?? []).length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-10 text-center">
          <Play className="mx-auto mb-2 h-8 w-8 text-muted-foreground" />
          <p className="text-sm font-medium text-foreground">No videos yet</p>
          <p className="text-xs text-muted-foreground">Upload the first one to get KliqTube going.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {(videos ?? []).map((v) => (
            <VideoThumb key={v.id} video={v} onOpen={() => setWatching(v.id)} />
          ))}
        </div>
      )}
    </div>
  );
}

export default KliqTube;
