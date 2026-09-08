import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { KliqPost } from "../types";
import { kliqApi } from "../api";
import { Composer } from "./Composer";
import { PostCard } from "./PostCard";
import { ProfileView } from "./ProfileView";
import { StoriesBar } from "./StoriesBar";

const FEED_KEY = ["kliq365", "feed"];

export function Feed() {
  const queryClient = useQueryClient();
  const [viewingProfile, setViewingProfile] = useState<string | null>(null);

  const { data: posts, isPending, isError } = useQuery({
    queryKey: FEED_KEY,
    queryFn: () => kliqApi.getFeed(),
  });

  const updatePost = (updated: KliqPost) => {
    queryClient.setQueryData<KliqPost[]>(FEED_KEY, (prev) =>
      (prev ?? []).map((p) => (p.id === updated.id ? updated : p)),
    );
  };

  const prependPost = (post: KliqPost) => {
    queryClient.setQueryData<KliqPost[]>(FEED_KEY, (prev) => [post, ...(prev ?? [])]);
  };

  if (viewingProfile) {
    return (
      <ProfileView
        username={viewingProfile}
        onBack={() => setViewingProfile(null)}
        onPostChange={updatePost}
      />
    );
  }

  return (
    <div className="mx-auto w-full max-w-xl space-y-4">
      <StoriesBar />
      <Composer onPosted={prependPost} />

      {isPending && (
        <div className="space-y-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-40 animate-pulse rounded-2xl border border-border bg-card" />
          ))}
        </div>
      )}

      {isError && (
        <p className="rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-foreground">
          The feed couldn't load. Please refresh to try again.
        </p>
      )}

      {posts?.map((post) => (
        <PostCard
          key={post.id}
          post={post}
          onChange={updatePost}
          onAuthorClick={setViewingProfile}
        />
      ))}
    </div>
  );
}
