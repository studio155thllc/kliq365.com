'use strict';

/** Mobile search via Typesense with a MongoDB substring fallback. */
const { mobilePost } = require('./shared');

module.exports = function searchRoutes(router, ctx) {
  const { coll, mobileAuth, typesenseClient, loadFeedPage, findUserDocById } = ctx;

  // GET /search?q=&type=posts|users|hashtags|all
  router.get('/search', mobileAuth, async (req, res, next) => {
    try {
      const q = String(req.query.q || '').trim();
      const ql = q.toLowerCase().replace(/^#/, '');
      const type = String(req.query.type || 'all');
      const { posts } = await loadFeedPage(200, null, req.user.id);
      const byId = new Map(posts.map((p) => [String(p.id), p]));
      const hit = (...f) => !ql || f.some((x) => String(x || '').toLowerCase().includes(ql));

      let postHits = [];
      if (type === 'all' || type === 'posts') {
        const tsIds = await typesenseClient.searchIds('posts', ql, 'text,author_username', 50);
        if (tsIds && tsIds.length) {
          const seen = new Set();
          for (const id of tsIds) { const p = byId.get(String(id)); if (p && !seen.has(String(id))) { seen.add(String(id)); postHits.push(p); } }
          for (const p of posts) if (hit(p.text, p.author?.username) && !seen.has(String(p.id))) { seen.add(String(p.id)); postHits.push(p); }
        } else {
          postHits = posts.filter((p) => hit(p.text, p.author?.username));
        }
      }

      let users = [];
      if (type === 'all' || type === 'users') {
        const usersCol = await coll('users');
        const tsUserIds = await typesenseClient.searchIds('users', ql, 'username,name,bio', 20);
        let docs;
        if (tsUserIds && tsUserIds.length) {
          docs = (await Promise.all(tsUserIds.map((id) => findUserDocById(id)))).filter(Boolean);
        } else {
          docs = (await usersCol.find({}).toArray()).filter((u) => hit(u.username, u.name, u.full_name, u.bio)).slice(0, 20);
        }
        users = docs.map((u) => ({ id: String(u.id), username: u.username, avatar: u.avatar || null, verified: !!u.verified }));
      }

      let hashtags = [];
      if (type === 'all' || type === 'hashtags') {
        const counts = new Map();
        for (const p of posts) for (const raw of String(p.text || '').match(/#[\w]+/g) || []) {
          const tag = raw.slice(1).toLowerCase();
          if (!ql || tag.includes(ql)) counts.set(tag, (counts.get(tag) || 0) + 1);
        }
        hashtags = [...counts.entries()].map(([tag, post_count]) => ({ tag, post_count })).sort((a, b) => b.post_count - a.post_count);
      }

      return res.json({ posts: postHits.map(mobilePost), users, hashtags });
    } catch (err) {
      return next(err);
    }
  });
};
