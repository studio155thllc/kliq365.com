import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Eye, Heart, Search, Upload, X } from "lucide-react";
import { toast } from "sonner";
import type { KliqVideo, KliqVideoVisibility } from "../types";
import { kliqApi } from "../api";
import { Avatar } from "./Avatar";
import { compact, timeAgo } from "../lib/time";

const VIDEOS_KEY = ["kliq365", "videos"];

function duration(seconds: number) {
  if (!seconds) return "";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function KliqTube({ onOpenProfile }: { onOpenProfile?: ((username: string) => void) | undefined }) {
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [openVideo, setOpenVideo] = useState<KliqVideo | null>(null);
  const [uploading, setUploading] = useState(false);

  const { data: videos, isPending } = useQuery({
    queryKey: [...VIDEOS_KEY, search],
    queryFn: () => kliqApi.getVideos(search ? { q: search } : undefined),
  });

  if (openVideo) {
    return (
      <WatchPage
        video={openVideo}
        onBack={() => setOpenVideo(null)}
        onOpenProfile={onOpenProfile}
      />
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h1 className="font-display text-xl font-bold text-foreground">KliqTube</h1>
        <form
          className="flex flex-1 items-center gap-2 rounded-full border border-border bg-card px-3 py-2"
          onSubmit={(e) => {
            e.preventDefault();
            setSearch(query.trim());
          }}
        >
          <Search className="h-4 w-4 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search videos"
            className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
        </form>
        <button
          type="button"
          onClick={() => setUploading(true)}
          className="flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
        >
          <Upload className="h-4 w-4" />
          Upload
        </button>
      </div>

      {isPending && (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-52 animate-pulse rounded-2xl border border-border bg-card" />
          ))}
        </div>
      )}

      {videos && videos.length === 0 && (
        <p className="rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">
          No videos yet. Upload the first one.
        </p>
      )}

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {videos?.map((video) => (
          <button
            key={video.id}
            type="button"
            onClick={() => setOpenVideo(video)}
            className="group text-left"
          >
            <div className="relative aspect-video overflow-hidden rounded-2xl border border-border bg-black">
              {video.posterUrl ? (
                <img
                  src={video.posterUrl}
                  alt={video.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform group-hover:scale-105"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-xs text-white/60">
                  {video.status === "processing" ? "Processing…" : "No preview"}
                </div>
              )}
              {video.durationSeconds > 0 && (
                <span className="absolute bottom-2 right-2 rounded bg-black/80 px-1.5 py-0.5 text-[11px] font-medium text-white">
                  {duration(video.durationSeconds)}
                </span>
              )}
              {video.status === "processing" && (
                <span className="absolute left-2 top-2 rounded-full bg-accent px-2 py-0.5 text-[11px] font-semibold text-accent-foreground">
                  Processing
                </span>
              )}
            </div>
            <div className="mt-2 flex gap-3">
              <Avatar user={video.author} size={34} />
              <div className="min-w-0">
                <p className="line-clamp-2 text-sm font-semibold text-foreground">{video.title}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{video.author.displayName}</p>
                <p className="text-xs text-muted-foreground">
                  {compact(video.viewsCount)} views · {timeAgo(video.createdAt)}
                </p>
              </div>
            </div>
          </button>
        ))}
      </div>

      {uploading && <UploadDialog onClose={() => setUploading(false)} />}
    </div>
  );
}

function WatchPage({
  video,
  onBack,
  onOpenProfile,
}: {
  video: KliqVideo;
  onBack: () => void;
  onOpenProfile?: ((username: string) => void) | undefined;
}) {
  const queryClient = useQueryClient();
  const [current, setCurrent] = useState(video);
  const [text, setText] = useState("");
  const viewSent = useRef(false);

  const { data: comments } = useQuery({
    queryKey: ["kliq365", "video-comments", video.id],
    queryFn: () => kliqApi.getVideoComments(video.id),
  });

  const { data: channel } = useQuery({
    queryKey: ["kliq365", "channel", video.author.username],
    queryFn: () => kliqApi.getChannel(video.author.username),
  });

  useEffect(() => {
    if (viewSent.current) return;
    viewSent.current = true;
    void kliqApi.recordVideoView(video.id).catch(() => undefined);
  }, [video.id]);

  const like = async () => {
    setCurrent((v) => ({
      ...v,
      likedByMe: !v.likedByMe,
      likesCount: v.likesCount + (v.likedByMe ? -1 : 1),
    }));
    try {
      setCurrent(await kliqApi.toggleVideoLike(video.id));
    } catch {
      toast.error("Couldn't save that like.");
    }
  };

  const comment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    const body = text.trim();
    setText("");
    try {
      await kliqApi.addVideoComment(video.id, body);
      await queryClient.invalidateQueries({ queryKey: ["kliq365", "video-comments", video.id] });
    } catch {
      toast.error("Comment didn't send.");
    }
  };

  const subscribe = async () => {
    try {
      const updated = await kliqApi.toggleChannelSubscribe(video.author.username);
      queryClient.setQueryData(["kliq365", "channel", video.author.username], updated);
    } catch {
      toast.error("Couldn't update your subscription.");
    }
  };

  const src = current.hlsUrl ?? current.mp4Url;

  return (
    <div className="mx-auto w-full max-w-3xl">
      <button
        type="button"
        onClick={onBack}
        className="mb-3 flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Back to KliqTube
      </button>

      <div className="overflow-hidden rounded-2xl border border-border bg-black">
        {current.status === "processing" ? (
          <div className="flex aspect-video items-center justify-center text-sm text-white/70">
            Still processing — this video will play shortly.
          </div>
        ) : (
          <video
            src={src}
            poster={current.posterUrl}
            controls
            playsInline
            className="aspect-video w-full bg-black"
          />
        )}
      </div>

      <h1 className="mt-3 font-display text-lg font-bold text-foreground">{current.title}</h1>
      <p className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <Eye className="h-3.5 w-3.5" /> {compact(current.viewsCount)} views
        </span>
        <span>{timeAgo(current.createdAt)}</span>
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-3 border-y border-border py-3">
        <button
          type="button"
          onClick={() => onOpenProfile?.(current.author.username)}
          className="flex items-center gap-2"
        >
          <Avatar user={current.author} size={38} />
          <span className="text-sm">
            <span className="block font-semibold text-foreground">{current.author.displayName}</span>
            <span className="block text-xs text-muted-foreground">
              {compact(channel?.subscribersCount ?? 0)} subscribers
            </span>
          </span>
        </button>
        <button
          type="button"
          onClick={subscribe}
          className={`rounded-full px-4 py-1.5 text-sm font-semibold ${
            channel?.subscribed
              ? "border border-border text-foreground"
              : "bg-primary text-primary-foreground"
          }`}
        >
          {channel?.subscribed ? "Subscribed" : "Subscribe"}
        </button>
        <button
          type="button"
          onClick={like}
          className="ml-auto flex items-center gap-1.5 rounded-full border border-border px-4 py-1.5 text-sm text-foreground"
        >
          <Heart className={`h-4 w-4 ${current.likedByMe ? "fill-primary text-primary" : ""}`} />
          {compact(current.likesCount)}
        </button>
      </div>

      {current.description && (
        <p className="mt-3 whitespace-pre-wrap rounded-2xl bg-muted p-3 text-sm text-foreground">
          {current.description}
        </p>
      )}

      <h2 className="mt-5 text-sm font-semibold text-foreground">
        {comments?.length ?? 0} comments
      </h2>
      <form onSubmit={comment} className="mt-2 flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Add a comment"
          className="flex-1 rounded-full border border-border bg-card px-4 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
        />
        <button
          type="submit"
          className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
        >
          Post
        </button>
      </form>

      <ul className="mt-3 space-y-3 pb-6">
        {comments?.map((c) => (
          <li key={c.id} className="flex gap-3">
            <Avatar user={c.author} size={32} />
            <div>
              <p className="text-xs text-muted-foreground">
                {c.author.displayName} · {timeAgo(c.createdAt)}
              </p>
              <p className="text-sm text-foreground">{c.text}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function UploadDialog({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState<KliqVideoVisibility>("public");
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState<number | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !title.trim()) return;
    setProgress(0);
    try {
      await kliqApi.uploadVideo({ title: title.trim(), description, visibility, file }, setProgress);
      await queryClient.invalidateQueries({ queryKey: VIDEOS_KEY });
      toast.success("Uploaded — it will appear as soon as processing finishes.");
      onClose();
    } catch {
      toast.error("Upload failed. Please try again.");
      setProgress(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-4">
      <form
        onSubmit={submit}
        className="w-full max-w-lg rounded-t-3xl border border-border bg-card p-5 sm:rounded-3xl"
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-foreground">Upload to KliqTube</h2>
          <button type="button" onClick={onClose} aria-label="Close">
            <X className="h-5 w-5 text-muted-foreground" />
          </button>
        </div>

        <input
          type="file"
          accept="video/*"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="w-full rounded-xl border border-border bg-background p-2 text-sm text-foreground"
        />
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Title"
          maxLength={120}
          className="mt-3 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
        />
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Description"
          rows={3}
          maxLength={5000}
          className="mt-3 w-full resize-none rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
        />
        <select
          value={visibility}
          onChange={(e) => setVisibility(e.target.value as KliqVideoVisibility)}
          className="mt-3 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
        >
          <option value="public">Public</option>
          <option value="unlisted">Unlisted</option>
          <option value="private">Private</option>
        </select>

        {progress !== null && (
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-muted">
            <div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} />
          </div>
        )}

        <button
          type="submit"
          disabled={!file || !title.trim() || progress !== null}
          className="mt-4 w-full rounded-full bg-primary py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-40"
        >
          {progress === null ? "Publish" : `Uploading ${progress}%`}
        </button>
      </form>
    </div>
  );
}
