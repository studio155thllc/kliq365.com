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
  KliqChallengeInbox,
  KliqComment,
  KliqCommunity,
  KliqFeedPage,
  KliqGame,
  KliqGameChallenge,
  KliqLeaderboard,
  KliqPost,
  KliqProfile,
  KliqRadioStation,
  KliqScoreResult,
  KliqStory,
  KliqUser,
  NewRadioStationInput,
  RadioFollowResult,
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

  // KliqRadio
  getRadioStations: (genre?: string): Promise<KliqRadioStation[]> =>
    base.getRadioStations(genre),
  createRadioStation: (input: NewRadioStationInput): Promise<KliqRadioStation> =>
    base.createRadioStation(input),
  getRadioStation: (id: string): Promise<KliqRadioStation> => base.getRadioStation(id),
  toggleRadioFollow: (id: string): Promise<RadioFollowResult> => base.toggleRadioFollow(id),
  radioHeartbeat: (id: string, anonId?: string): Promise<number> =>
    base.radioHeartbeat(id, anonId),

  // Games hub
  getGames: (category?: string): Promise<KliqGame[]> => base.getGames(category),
  getGame: (slug: string): Promise<KliqGame> => base.getGame(slug),
  getGameLeaderboard: (slug: string): Promise<KliqLeaderboard> =>
    base.getGameLeaderboard(slug),
  submitGameScore: (slug: string, score: number): Promise<KliqScoreResult> =>
    base.submitGameScore(slug, score),
  sendGameChallenge: (slug: string, toUsername: string): Promise<KliqGameChallenge> =>
    base.sendGameChallenge(slug, toUsername),
  getGameChallenges: (): Promise<KliqChallengeInbox> => base.getGameChallenges(),
  acceptGameChallenge: (id: string): Promise<KliqGameChallenge> =>
    base.acceptGameChallenge(id),
  declineGameChallenge: (id: string): Promise<KliqGameChallenge> =>
    base.declineGameChallenge(id),
};

export default kliqApi;
