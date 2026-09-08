import { useState } from "react";
import { BadgeCheck, Heart, MessageCircle, Share2, Bookmark } from "lucide-react";
import { toast } from "sonner";
import type { KliqComment, KliqPost } from "../types";
import { kliqApi } from "../api";
import { Avatar } from "./Avatar";

function timeAgo(isoDate: string): string {
  const mins = Math.max(0, Math.floor((Date.now() - new Date(isoDate).getTime()) / 60_000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}

interface PostCardProps {
  post: KliqPost;
  onChange: (p: KliqPost) => void;
  onAuthorClick?: (username: string) => void;
}

export function PostCard({ post, onChange, onAuthorClick }: PostCardProps) {
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [comments, setComments] = useState<KliqComment[] | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);

  const toggleLike = async () => {
    try {
      const updated = await kliqApi.toggleLike(post.id);
      onChange(updated);
    } catch {
      toast.error("Couldn't update like — please try again.");
    }
  };

  const toggleComments = async () => {
    const next = !commentsOpen;
    setCommentsOpen(next);
    if (next && comments === null) {
      try {
        setComments(await kliqApi.getComments(post.id));
      } catch {
        toast.error("Couldn't load comments.");
      }
    }
  };

  const submitComment = async () => {
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    try {
      const comment = await kliqApi.addComment(post.id, text);
      setComments((prev) => [...(prev ?? []), comment]);
      onChange({ ...post, commentsCount: post.commentsCount + 1 });
      setDraft("");
    } catch {
      toast.error("Couldn't post comment.");
    } finally {
      setSending(false);
    }
  };

  return (
    <article className="rounded-2xl border border-border bg-card p-4 shadow-sm transition-colors hover:border-input">
      <header className="flex items-center gap-3">
        <button
          onClick={() => onAuthorClick?.(post.author.username)}
          className="shrink-0 rounded-full focus:outline-none focus:ring-2 focus:ring-ring"
          aria-label={`View ${post.author.displayName}'s profile`}
        >
          <Avatar user={post.author} />
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1">
            <button
              onClick={() => onAuthorClick?.(post.author.username)}
              className="truncate font-display font-semibold text-card-foreground hover:underline focus:outline-none"
            >
              {post.author.displayName}
            </button>
            {post.author.verified && (
              <BadgeCheck className="h-4 w-4 shrink-0 text-accent" aria-label="Verified" />
            )}
          </div>
          <div className="text-sm text-muted-foreground">
            @{post.author.username} · {timeAgo(post.createdAt)}
          </div>
        </div>
      </header>

      <p className="mt-3 whitespace-pre-wrap text-[15px] leading-relaxed text-card-foreground">
        {post.text}
      </p>

      {post.mediaUrl && (
        <div className="mt-3 overflow-hidden rounded-xl border border-border">
          {post.mediaType === "video" ? (
            <video src={post.mediaUrl} controls className="max-h-[480px] w-full bg-black object-contain" />
          ) : (
            <img src={post.mediaUrl} alt="" loading="lazy" className="max-h-[480px] w-full object-cover" />
          )}
        </div>
      )}

      <footer className="mt-3 flex items-center gap-1 text-muted-foreground">
        <button
          onClick={toggleLike}
          className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm transition-colors hover:bg-muted ${
            post.likedByMe ? "text-primary" : ""
          }`}
          aria-pressed={post.likedByMe}
        >
          <Heart className={`h-4.5 w-4.5 ${post.likedByMe ? "fill-primary" : ""}`} />
          {post.likesCount.toLocaleString()}
        </button>
        <button
          onClick={toggleComments}
          className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm transition-colors hover:bg-muted"
          aria-expanded={commentsOpen}
        >
          <MessageCircle className="h-4.5 w-4.5" />
          {post.commentsCount.toLocaleString()}
        </button>
        <button
          onClick={() => toast.info("Sharing is coming to this preview soon.")}
          className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm transition-colors hover:bg-muted"
        >
          <Share2 className="h-4.5 w-4.5" />
          {post.sharesCount.toLocaleString()}
        </button>
        <button
          onClick={() => toast.success("Saved to your bookmarks.")}
          className="ml-auto rounded-full p-1.5 transition-colors hover:bg-muted"
          aria-label="Save post"
        >
          <Bookmark className="h-4.5 w-4.5" />
        </button>
      </footer>

      {commentsOpen && (
        <div className="mt-3 border-t border-border pt-3">
          <div className="flex items-center gap-2">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && submitComment()}
              placeholder="Add a comment…"
              className="min-w-0 flex-1 rounded-full border border-input bg-muted px-4 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
            <button
              onClick={submitComment}
              disabled={!draft.trim() || sending}
              className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity disabled:opacity-40"
            >
              Post
            </button>
          </div>

          {comments === null ? (
            <p className="mt-3 text-sm text-muted-foreground">Loading comments…</p>
          ) : comments.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">Be the first to comment.</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {comments.map((c) => (
                <li key={c.id} className="flex gap-2.5">
                  <Avatar user={c.author} size={30} />
                  <div className="rounded-xl bg-muted px-3 py-2 text-sm">
                    <span className="mr-2 font-semibold text-foreground">{c.author.displayName}</span>
                    <span className="text-muted-foreground">{timeAgo(c.createdAt)}</span>
                    <p className="mt-0.5 text-foreground">{c.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </article>
  );
}
