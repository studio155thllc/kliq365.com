/**
 * Base44 entity type definitions - aligned with Base44 model.
 * Use for API calls and entity shapes.
 */

/** Base44 entity names (REST: /entities/{EntityName}) */
export const ENTITY_NAMES = [
  'Activity',
  'Ad',
  'AdCampaign',
  'AdClick',
  'AdImpression',
  'AdminDuty',
  'AdminLog',
  'AdminOneTimeCode',
  'AdminRole',
  'AudienceSegment',
  'Brand',
  'Campaign',
  'Challenge',
  'ChessGame',
  'ChessInvite',
  'ChessMessage',
  'CloudEvent',
  'CodeChangeRequest',
  'Comment',
  'ContentPost',
  'Conversation',
  'CustomBackground',
  'Education',
  'Event',
  'EventSubscription',
  'Follow',
  'ForumReply',
  'ForumTopic',
  'Gift',
  'Group',
  'Hashtag',
  'JobListing',
  'JobPostingDraft',
  'JobTemplate',
  'LifeEvent',
  'LiveStream',
  'MarketplaceListing',
  'MarketplaceOffer',
  'Message',
  'Notification',
  'Post',
  'PostHashtag',
  'ProfileShowcase',
  'Reel',
  'Referral',
  'Report',
  'Revenue',
  'Role',
  'SavedMarketplaceListing',
  'SavedPost',
  'SellerReview',
  'Story',
  'StreamChat',
  'StreamFollower',
  'StreamViewing',
  'Subscription',
  'TokenGift',
  'TokenPurchase',
  'UserRole',
  'WorkExperience',
];

/** Server fields added by Base44 to all entities */
export const BASE44_SERVER_FIELDS = ['id', 'created_date', 'updated_date', 'createdAt', 'updatedAt'];

/** User entity - common Base44 User fields */
export const USER_FIELDS = [
  'email',
  'username',
  'name',
  'display_name',
  'profile_photo_url',
  'profile_photo',
  'cover_photo_url',
  'cover_photo',
  'bio',
  'location',
  'website',
  'role',
  'verified',
  'user_email',
  'mutuals',
];

/** Post entity - common Base44 Post fields */
export const POST_FIELDS = [
  'content',
  'images',
  'video_url',
  'thumbnail',
  'author_name',
  'author_email',
  'author_photo_url',
  'reactions',
  'shares_count',
  'space',
  'location',
  'created_date',
  'updated_date',
];

/** Story entity - common Base44 Story fields */
export const STORY_FIELDS = [
  'user_email',
  'user_name',
  'media_url',
  'thumbnail_url',
  'view_count',
  'created_date',
];

/** Check if entity name is valid */
export function isValidEntity(name) {
  return ENTITY_NAMES.includes(name) || name === 'User';
}
