import { useEffect } from "react";
import { X, ChevronLeft, ChevronRight } from "lucide-react";
import type { KliqStory } from "../types";
import { Avatar } from "./Avatar";

/**
 * Full-screen story viewer. Marks the current story viewed on display and
 * supports keyboard / tap navigation. (Scaffold implementation — safe to
 * replace with the Lovable-generated StoryViewer.)
 */
export function StoryViewer({
  stories,
  index,
  onNavigate,
  onClose,
  onViewed,
}: {
  stories: KliqStory[];
  index: number;
  onNavigate: (index: number) => void;
  onClose: () => void;
  onViewed: (storyId: string) => void;
}) {
  const story = stories[index];
  const storyId = story?.id;

  useEffect(() => {
    if (storyId) onViewed(storyId);
  }, [storyId, onViewed]);

  useEffect(() => {
    const goPrev = () => onNavigate(Math.max(0, index - 1));
    const goNext = () => {
      if (index < stories.length - 1) onNavigate(index + 1);
      else onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") goNext();
      else if (e.key === "ArrowLeft") goPrev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, stories.length, onNavigate, onClose]);

  if (!story) return null;

  const goPrev = () => onNavigate(Math.max(0, index - 1));
  const goNext = () => {
    if (index < stories.length - 1) onNavigate(index + 1);
    else onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Story by ${story.author.displayName}`}
    >
      <div className="relative flex w-full max-w-sm flex-col overflow-hidden rounded-2xl bg-card">
        {/* Progress segments */}
        <div className="absolute left-0 right-0 top-0 z-10 flex gap-1 p-2">
          {stories.map((s, i) => (
            <span
              key={s.id}
              className={`h-1 flex-1 rounded-full ${i <= index ? "bg-white" : "bg-white/30"}`}
            />
          ))}
        </div>

        {/* Header */}
        <div className="absolute left-0 right-0 top-4 z-10 flex items-center justify-between px-3 pt-2">
          <div className="flex items-center gap-2">
            <span className="rounded-full border-2 border-white/70">
              <Avatar user={story.author} size={36} />
            </span>
            <span className="text-sm font-medium text-white drop-shadow">
              {story.author.displayName}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close stories"
            className="rounded-full bg-black/40 p-1.5 text-white hover:bg-black/60"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Media */}
        <div className="flex aspect-[9/16] items-center justify-center bg-black">
          {story.mediaType === "video" ? (
            <video
              key={story.id}
              src={story.mediaUrl}
              className="h-full w-full object-contain"
              autoPlay
              controls
              playsInline
            />
          ) : (
            <img
              key={story.id}
              src={story.mediaUrl}
              alt={story.caption || `${story.author.displayName}'s story`}
              className="h-full w-full object-contain"
            />
          )}
        </div>

        {/* Caption */}
        {story.caption && (
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-4 text-sm text-white">
            {story.caption}
          </div>
        )}

        {/* Tap zones / nav */}
        <button
          type="button"
          onClick={goPrev}
          aria-label="Previous story"
          disabled={index === 0}
          className="absolute inset-y-0 left-0 z-10 flex w-1/3 items-center justify-start pl-2 text-white/0 hover:text-white/80 disabled:cursor-default"
        >
          <ChevronLeft className="h-6 w-6" />
        </button>
        <button
          type="button"
          onClick={goNext}
          aria-label="Next story"
          className="absolute inset-y-0 right-0 z-10 flex w-1/3 items-center justify-end pr-2 text-white/0 hover:text-white/80"
        >
          <ChevronRight className="h-6 w-6" />
        </button>
      </div>
    </div>
  );
}

export default StoryViewer;
