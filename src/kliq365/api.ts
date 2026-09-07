/**
 * KLIQ365 API surface for the modern (Lovable-generated) UI module.
 *
 * This is the single integration seam: components import `{ kliqApi }` from
 * "../api". It delegates to the verified, backend-connected service in
 * `@/api/kliqApi`, exposing the method names/signatures the components call.
 *
 * Base URL resolution and adapters live in `@/api/*`; edit this file if a
 * route name or method signature ever needs to change — the UI never does.
 */
import { kliqApi as base } from "@/api/kliqApi";
import type {
  KliqComment,
  KliqCommunity,
  KliqFeedPage,
  KliqPost,
  KliqProfile,
  KliqStory,
  KliqUser,
} from "./types";

export const kliqApi = {
  // Feed + posts
  getFeed: (): Promise<KliqFeedPage> => base.getFeed(),
  getUsers: (): Promise<KliqUser[]> => base.getUsers(),
  createPost: (text: string, mediaFile?: File | null): Promise<KliqPost> =>
    base.createPost({ text, mediaFile }),
  getComments: (postId: string): Promise<KliqComment[]> => base.getComments(postId),
  addComment: (postId: string, text: string): Promise<KliqComment> =>
    base.addComment(postId, text),

  // Profiles + follow graph
  getProfile: (username: string): Promise<KliqProfile> => base.getProfile(username),
  getUserPosts: (username: string): Promise<KliqPost[]> => base.getUserPosts(username),
  toggleFollow: (username: string): Promise<KliqProfile> => base.toggleFollow(username),

  // Communities ("Kliqs")
  getCommunities: (category?: string): Promise<KliqCommunity[]> => base.getCommunities(category),
  toggleCommunityJoin: (slug: string): Promise<KliqCommunity> => base.toggleCommunityJoin(slug),
  getCommunityPosts: (slug: string): Promise<KliqPost[]> => base.getCommunityPosts(slug),

  // Stories
  getStories: (): Promise<KliqStory[]> => base.getStories(),
  createStory: (mediaFile: File, caption?: string): Promise<KliqStory> =>
    base.createStory({ mediaFile, caption }),
  markStoryViewed: async (storyId: string): Promise<void> => {
    await base.viewStory(storyId);
  },
};

export default kliqApi;
