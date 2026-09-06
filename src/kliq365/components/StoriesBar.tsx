import { useCallback, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import type { KliqStory } from "../types";
import { kliqApi } from "../api";
import { Avatar } from "./Avatar";
import { StoryViewer } from "./StoryViewer";

export const STORIES_KEY = ["kliq365", "stories"];

export function StoriesBar() {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [uploading, setUploading] = useState(false);

  const { data: stories } = useQuery({
    queryKey: STORIES_KEY,
    queryFn: () => kliqApi.getStories(),
  });

  const openStory = (index: number) => setViewerIndex(index);
  const closeViewer = useCallback(() => setViewerIndex(null), []);

  const handleViewed = useCallback(
    (storyId: string) => {
      void kliqApi.markStoryViewed(storyId);
      queryClient.setQueryData<KliqStory[]>(STORIES_KEY, (prev) =>
        (prev ?? []).map((s) => (s.id === storyId ? { ...s, viewedByMe: true } : s)),
      );
    },
    [queryClient],
  );

  const handleAddStory = async (file: File) => {
    setUploading(true);
    try {
      const story = await kliqApi.createStory(file);
      queryClient.setQueryData<KliqStory[]>(STORIES_KEY, (prev) => [story, ...(prev ?? [])]);
      toast.success("Your story is live for 24 hours");
    } catch {
      toast.error("Couldn't post your story. Try again.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-3">
      <div className="flex gap-3 overflow-x-auto pb-1">
        {/* Add story */}
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="flex w-16 shrink-0 flex-col items-center gap-1.5"
          aria-label="Add to your story"
        >
          <span className="relative">
            <Avatar user={{ id: "me", username: "you", displayName: "You" }} size={56} />
            <span className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-card bg-primary text-primary-foreground">
              <Plus className="h-3 w-3" />
            </span>
          </span>
          <span className="max-w-16 truncate text-[11px] text-muted-foreground">
            {uploading ? "Posting…" : "Your story"}
          </span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,video/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleAddStory(file);
            e.target.value = "";
          }}
        />

        {stories?.map((story, i) => (
          <button
            key={story.id}
            type="button"
            onClick={() => openStory(i)}
            className="flex w-16 shrink-0 flex-col items-center gap-1.5"
            aria-label={`View ${story.author.displayName}'s story`}
          >
            <span
              className={`rounded-full p-[3px] ${
                story.viewedByMe
                  ? "bg-border"
                  : "bg-gradient-to-tr from-primary via-primary/70 to-accent"
              }`}
            >
              <span className="block rounded-full border-2 border-card">
                <Avatar user={story.author} size={56} />
              </span>
            </span>
            <span className="max-w-16 truncate text-[11px] text-muted-foreground">
              {story.author.displayName}
            </span>
          </button>
        ))}
      </div>

      {viewerIndex !== null && stories && stories[viewerIndex] && (
        <StoryViewer
          stories={stories}
          index={viewerIndex}
          onNavigate={setViewerIndex}
          onClose={closeViewer}
          onViewed={handleViewed}
        />
      )}
    </div>
  );
}

export default StoriesBar;
