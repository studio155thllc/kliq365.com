# Profile.jsx – Remove Base44 and Use Pluggable API

Use this as a checklist when you replace Base44 in your Profile page.

## 1. Remove Base44 import

**Delete:**
```js
import { base44 } from '@/api/base44Client';
```

## 2. Get current user (pluggable)

**Replace:**
```js
const currentUser = await base44.auth.me();
setUser(currentUser);
```

**With one of:**

- From context: `const user = useUser();` and use `user` (and optional `getCurrentUser` to refetch).
- From props: accept `user` and/or `getCurrentUser` (async function that returns the logged-in user).

**Example:**
```js
// Option A: from context
const { user: ctxUser, getCurrentUser } = useUser();
useEffect(() => {
  if (ctxUser) setUser(ctxUser);
  else if (getCurrentUser) getCurrentUser().then(setUser);
}, [ctxUser, getCurrentUser]);
```

## 3. Save profile (pluggable)

**Replace:**
```js
await base44.auth.updateMe(updateData);
// and forceUpdateUserNameGlobal if name changed
```

**With:**
```js
if (onSaveProfile) await onSaveProfile(updateData);
// Optional: if (onUpdateDisplayName) await onUpdateDisplayName(updateData.full_name);
```

Pass `onSaveProfile` from a parent or context (e.g. your auth/API service).

## 4. Followers / following (pluggable)

**Replace:**
```js
const followersData = await base44.entities.Follow.filter({ following_email: currentUser.email }, '', 50);
const followingData = await base44.entities.Follow.filter({ follower_email: currentUser.email }, '', 50);
// then base44.entities.User.filter for user details
```

**With:**
```js
// Call your API, e.g.:
const [followersList, followersCount] = await getFollowers(currentUser.email);
const [followingList, followingCount] = await getFollowing(currentUser.email);
setFollowers(followersList);
setFollowing(followingList);
setFollowersCount(followersCount);
setFollowingCount(followingCount);
```

Implement `getFollowers` and `getFollowing` in your backend/API layer.

## 5. File uploads (pluggable)

**Replace:**
```js
const { file_url } = await base44.integrations.Core.UploadFile({ file });
await base44.auth.updateMe({ cover_photo_url: file_url, ... });
```

**With:**
```js
const fileUrl = await onUploadCover(file);  // or onUploadProfile(file)
if (fileUrl) setUser(prev => ({ ...prev, cover_photo_url: fileUrl, ... }));
```

Add props: `onUploadCover`, `onUploadProfile` (each receives a `File`, returns a URL string or throws).

## 6. Posts (pluggable)

**Replace:**
```js
const allPosts = await base44.entities.Post.filter({ author_email: user.email }, '-created_date', 50);
```

**With:**
```js
const allPosts = await getPosts(user.email);  // your API
```

Use in your existing `useQuery` `queryFn` and pass `getPosts` from props/context.

## 7. Create post with media (pluggable)

**Replace:**
```js
const { file_url } = await base44.integrations.Core.UploadFile({ file });
await base44.entities.Post.create({ content, author_name, author_email, images, video_url, space: 'Posts' });
```

**With:**
- Upload: `const url = await uploadMedia(file);` (your API).
- Create post: `await createPost({ content, author_email, images: [...], video_url });` (your API).

## 8. Stories (pluggable)

**Replace:**
```js
const { file_url } = await base44.integrations.Core.UploadFile({ file });
await base44.entities.Story.create({ user_email, user_name, media_url: file_url, ... });
```

**With:**
```js
if (onAddStory) await onAddStory(file);
```

Implement `onAddStory` to upload the file and create the story in your backend.

## 9. Avatar selector (pre-defined URL)

**Replace:**
```js
await base44.auth.updateMe({ profile_photo_url: avatarUrl, profile_photo: avatarUrl });
```

**With:**
```js
if (onUploadProfile) await onUploadProfile(avatarUrl);  // or accept URL string
setUser(prev => ({ ...prev, profile_photo_url: avatarUrl, profile_photo: avatarUrl }));
```

If your avatar selector only passes a URL (no file), keep `onUploadProfile` as “set profile photo URL” in your API.

---

## Suggested props / context shape

```js
// From context or router/parent
user                    // current user object (or null)
getCurrentUser          // () => Promise<user>
onSaveProfile           // (data) => Promise<void>
onUploadCover           // (file: File) => Promise<string>
onUploadProfile         // (file: File | string) => Promise<string>
getPosts                // (authorEmail: string) => Promise<Post[]>
getFollowers            // (email: string) => Promise<{ list, count }>
getFollowing            // (email: string) => Promise<{ list, count }>
onAddStory              // (file: File) => Promise<void>
```

Implement these in your auth + API layer (e.g. Supabase, Firebase, or custom backend) and pass them into Profile.
