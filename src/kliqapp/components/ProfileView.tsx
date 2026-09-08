import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, BadgeCheck } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { KliqPost, KliqProfile } from "../types";
import { kliqApi } from "../api";
import { Avatar } from "./Avatar";
import { PostCard } from "./PostCard";

interface ProfileViewProps {
  username: string;
  onBack: () => void;
  onPostChange?: (post: KliqPost) => void;
}

export function ProfileView({ username, onBack, onPostChange }: ProfileViewProps) {
  const queryClient = useQueryClient();
  const [isTogglingFollow, setIsTogglingFollow] = useState(false);

  const profileQuery = useQuery({
    queryKey: ["kliq365", "profile", username],
    queryFn: () => kliqApi.getProfile(username),
  });

  const postsQuery = useQuery({
    queryKey: ["kliq365", "profile-posts", username],
    queryFn: () => kliqApi.getUserPosts(username),
  });

  const handleFollow = async () => {
    if (isTogglingFollow || !profileQuery.data) return;
    setIsTogglingFollow(true);
    try {
      const updated = await kliqApi.toggleFollow(username);
      queryClient.setQueryData<KliqProfile>(["kliq365", "profile", username], updated);
    } catch {
      toast.error("Couldn't update follow status.");
    } finally {
      setIsTogglingFollow(false);
    }
  };

  if (profileQuery.isPending) {
    return (
      <div className="mx-auto w-full max-w-xl space-y-4">
        <div className="h-48 animate-pulse rounded-2xl border border-border bg-card" />
        <div className="h-40 animate-pulse rounded-2xl border border-border bg-card" />
      </div>
    );
  }

  if (profileQuery.isError || !profileQuery.data) {
    return (
      <div className="mx-auto w-full max-w-xl rounded-2xl border border-destructive/40 bg-destructive/10 p-6 text-center">
        <p className="text-foreground">Profile not found.</p>
        <button
          onClick={onBack}
          className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to feed
        </button>
      </div>
    );
  }

  const profile = profileQuery.data;

  return (
    <div className="mx-auto w-full max-w-xl space-y-4">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back
      </button>

      <div className="rounded-2xl border border-border bg-card p-5">
        <div className="flex items-start gap-4">
          <Avatar user={profile} size={80} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <h1 className="truncate font-display text-xl font-bold text-card-foreground">
                {profile.displayName}
              </h1>
              {profile.verified && (
                <BadgeCheck className="h-5 w-5 shrink-0 text-accent" aria-label="Verified" />
              )}
            </div>
            <p className="text-sm text-muted-foreground">@{profile.username}</p>
            <p className="mt-2 text-sm text-card-foreground">{profile.bio}</p>

            <div className="mt-3 flex gap-4 text-sm">
              <span className="text-card-foreground">
                <strong className="font-semibold">{profile.postsCount.toLocaleString()}</strong>{" "}
                posts
              </span>
              <span className="text-card-foreground">
                <strong className="font-semibold">{profile.followersCount.toLocaleString()}</strong>{" "}
                followers
              </span>
              <span className="text-card-foreground">
                <strong className="font-semibold">{profile.followingCount.toLocaleString()}</strong>{" "}
                following
              </span>
            </div>

            <button
              onClick={handleFollow}
              disabled={isTogglingFollow}
              className={`mt-4 rounded-full px-6 py-2 text-sm font-semibold transition-opacity disabled:opacity-40 ${
                profile.isFollowing
                  ? "border border-border bg-transparent text-card-foreground hover:bg-muted"
                  : "bg-primary text-primary-foreground hover:opacity-90"
              }`}
            >
              {isTogglingFollow ? "Saving…" : profile.isFollowing ? "Following" : "Follow"}
            </button>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {postsQuery.isPending && (
          <div className="h-40 animate-pulse rounded-2xl border border-border bg-card" />
        )}
        {postsQuery.isError && (
          <p className="rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-foreground">
            Couldn't load posts.
          </p>
        )}
        {postsQuery.data?.map((post) => (
          <PostCard key={post.id} post={post} onChange={onPostChange ?? (() => {})} />
        ))}
        {postsQuery.data?.length === 0 && !postsQuery.isPending && (
          <p className="rounded-2xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
            No posts yet.
          </p>
        )}
      </div>
    </div>
  );
}
