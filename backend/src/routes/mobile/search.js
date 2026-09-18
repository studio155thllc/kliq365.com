'use strict';

const express = require('express');
const { formatMobilePost } = require('../../utils/mobileHelpers');
const typesenseClient = require('../../utils/typesenseClient');

function createSearchRouter(deps) {
  const router = express.Router();
  const {
    mongo,
    db,
    requireAuth,
    loadFeedPage,
    derivePostMedia,
    inferMediaType,
    findUserDocById,
    buildUserProfile,
  } = deps;

  router.get('/', ...requireAuth, async (req, res, next) => {
    try {
      const q = String(req.query.q || '').trim();
      const type = String(req.query.type || 'posts').toLowerCase();
      const { posts: feedPosts } = await loadFeedPage(200, null, req.userId);
      const hit = (...fields) =>
        !q || fields.some((f) => String(f || '').toLowerCase().includes(q.toLowerCase()));

      let posts = [];
      if (type === 'posts' || type === 'all') {
        posts = feedPosts.filter((p) => hit(p.text, p.content, p.author?.username));
        const tsPostIds = await typesenseClient.searchPostIds(q, 50);
        if (tsPostIds?.length) {
          const byId = new Map(feedPosts.map((p) => [String(p.id), p]));
          const seen = new Set(posts.map((p) => String(p.id)));
          for (const id of tsPostIds) {
            const p = byId.get(String(id));
            if (p && !seen.has(String(id))) {
              seen.add(String(id));
              posts.unshift(p);
            }
          }
        }
        posts = posts.slice(0, 20).map((p) => formatMobilePost(p, derivePostMedia, inferMediaType));
      }

      let users = [];
      if (type === 'users' || type === 'all') {
        const usersCol = await mongo.getCollection('users');
        let people = usersCol ? await usersCol.find({}).limit(200).toArray() : db.users;
        people = people.filter((u) => hit(u.username, u.name, u.full_name, u.bio)).slice(0, 20);
        const tsUserIds = await typesenseClient.searchUserIds(q, 20);
        if (tsUserIds?.length) {
          const seen = new Set(people.map((u) => String(u.id)));
          for (const id of tsUserIds) {
            let u = people.find((row) => String(row.id) === String(id));
            if (!u) u = await findUserDocById(id);
            if (u && !seen.has(String(u.id))) {
              seen.add(String(u.id));
              people.unshift(u);
            }
          }
        }
        users = await Promise.all(
          people.slice(0, 20).map(async (u) => {
            const profile = await buildUserProfile(u, req.userId);
            return {
              id: profile.id,
              username: profile.username,
              avatar: profile.avatar || profile.avatarUrl || '',
              verified: !!profile.verified,
            };
          }),
        );
      }

      let hashtags = [];
      if (type === 'hashtags' || type === 'all') {
        const tags = new Map();
        for (const p of feedPosts) {
          const text = `${p.text || p.content || ''}`;
          const matches = text.match(/#[\w]+/g) || [];
          for (const tag of matches) {
            const key = tag.toLowerCase();
            if (q && !key.includes(q.toLowerCase().replace(/^#/, ''))) continue;
            tags.set(key, (tags.get(key) || 0) + 1);
          }
        }
        hashtags = [...tags.entries()]
          .map(([tag, post_count]) => ({ tag, post_count }))
          .sort((a, b) => b.post_count - a.post_count)
          .slice(0, 20);
      }

      return res.json({ posts, users, hashtags });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = createSearchRouter;
