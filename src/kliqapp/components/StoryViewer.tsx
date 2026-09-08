import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { KliqStory } from "../types";
import { Avatar } from "./Avatar";

const STORY_DURATION_MS = 5000;

interface StoryViewerProps {
  stories: KliqStory[];
  index: number;
  onNavigate: (index: number) => void;
  onClose: () => void;
  onViewed: (storyId: string) => void;
}

function timeAgo(isoDate: string): string {
  const mins = Math.floor((Date.now() - new Date(isoDate).getTime()) / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export function StoryViewer({ stories, index, onNavigate, onClose, onViewed }: StoryViewerProps) {
  const story = stories[index]!;
  const [progress, setProgress] = useState(0);

  const goNext = useCallback(() => {
    if (index < stories.length - 1) onNavigate(index + 1);
    else onClose();
  }, [index, stories.length, onNavigate, onClose]);

  const goPrev = useCallback(() => {
    if (index > 0) onNavigate(index - 1);
  }, [index, onNavigate]);

  // Mark viewed + auto-advance timer for image stories
  useEffect(() => {
    onViewed(story.id);
    setProgress(0);
    if (story.mediaType === "video") return; // videos advance onEnded
    const started = Date.now();
    const tick = window.setInterval(() => {
      const pct = ((Date.now() - started) / STORY_DURATION_MS) * 100;
      if (pct >= 100) {
        window.clearInterval(tick);
        goNext();
      } else {
        setProgress(pct);
      }
    }, 50);
    return () => window.clearInterval(tick);
  }, [story.id, story.mediaType, goNext, onViewed]);

  // Keyboard navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") goNext();
      if (e.key === "ArrowLeft") goPrev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goNext, goPrev, onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-background/95 backdrop-blur-sm"
      role="dialog"
      aria-label={`${story.author.displayName}'s story`}
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute right-4 top-4 rounded-full p-2 text-foreground hover:bg-muted"
        aria-label="Close stories"
      >
        <X className="h-6 w-6" />
      </button>

      {index > 0 && (
        <button
          type="button"
          onClick={goPrev}
          className="absolute left-4 rounded-full bg-muted p-2 text-foreground hover:bg-muted/70"
          aria-label="Previous story"
        >
          <ChevronLeft className="h-6 w-6" />
        </button>
      )}

      <div className="relative h-[80vh] w-full max-w-md overflow-hidden rounded-2xl border border-border bg-card">
        {/* Progress bars */}
        <div className="absolute inset-x-2 top-2 z-10 flex gap-1">
          {stories.map((s, i) => (
            <div key={s.id} className="h-0.5 flex-1 overflow-hidden rounded-full bg-foreground/20">
              <div
                className="h-full bg-foreground transition-none"
                style={{ width: i < index ? "100%" : i === index ? `${progress}%` : "0%" }}
              />
            </div>
          ))}
        </div>

        {/* Header */}
        <div className="absolute inset-x-0 top-4 z-10 flex items-center gap-2 bg-gradient-to-b from-background/70 to-transparent p-3">
          <Avatar user={story.author} size={32} />
          <div className="flex items-baseline gap-2">
            <span className="text-sm font-semibold text-foreground">
              {story.author.displayName}
            </span>
            <span className="text-xs text-muted-foreground">{timeAgo(story.createdAt)}</span>
          </div>
        </div>

        {/* Media */}
        {story.mediaType === "video" ? (
          <video
            key={story.id}
            src={story.mediaUrl}
            className="h-full w-full object-cover"
            autoPlay
            playsInline
            onEnded={goNext}
          />
        ) : (
          <img
            key={story.id}
            src={story.mediaUrl}
            alt={story.caption ?? `${story.author.displayName}'s story`}
            className="h-full w-full object-cover"
          />
        )}

        {/* Caption */}
        {story.caption && (
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-background/80 to-transparent p-4">
            <p className="text-sm text-foreground">{story.caption}</p>
          </div>
        )}

        {/* Tap zones */}
        <button
          type="button"
          className="absolute inset-y-0 left-0 w-1/3"
          onClick={goPrev}
          aria-label="Previous"
        />
        <button
          type="button"
          className="absolute inset-y-0 right-0 w-1/3"
          onClick={goNext}
          aria-label="Next"
        />
      </div>

      {index < stories.length - 1 && (
        <button
          type="button"
          onClick={goNext}
          className="absolute right-4 rounded-full bg-muted p-2 text-foreground hover:bg-muted/70"
          aria-label="Next story"
        >
          <ChevronRight className="h-6 w-6" />
        </button>
      )}
    </div>
  );
}
