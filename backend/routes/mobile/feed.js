'use strict';

/** Mobile feed: posts (list/create), likes, comments. */
const crypto = require('crypto');
const { nowIso, mobilePost, mobileComment } = require('./shared');

module.exports = function feedRoutes(router, ctx) {
  const {
    mongo,
    db,
    mobileAuth,
    typesenseClient,
    loadFeedPage,
    enrichPosts,
    serializePost,
    invalidateFeedCache,
    findPostById,
    getPostEngagement,
    serializeComment,
    emitToUser,
  } = ctx;

  // GET /posts?page&limit&cursor
  router.get('/posts', mobileAuth, async (req, res, next) => {
    try {
      const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
      const cursor = req.query.cursor || null;
      const { posts, nextCursor } = await loadFeedPage(limit, cursor, req.user.id);
      return res.json({ posts: posts.map(mobilePost), next_page_cursor: nextCursor || null });
    } catch (err) {
      return next(err);
    }
  });

  // POST /posts
  router.post('/posts', mobileAuth, async (req, res, next) => {
    try {
      const { title = '', content = '', media = [] } = req.body || {};
      const text = String(content || '').trim();
      const normMedia = (Array.isArray(media) ? media : [])
        .map((m) => ({ type: m.type || 'image', url: m.url || m.data || m.uri || '' }))
        .filter((m) => m.url);
      const post = {
        id: crypto.randomUUID(),
        title: String(title || ''),
        content: text,
        media: normMedia,
        visibility: 'public',
        created_at: nowIso(),
        author_id: req.user.id,
        author_username: req.user.username || (req.user.email || '').split('@')[0] || 'user',
        author_name: req.user.name || req.user.full_name || req.user.username,
        author_avatar: req.user.avatar || null,
        author_verified: !!req.user.verified,
      };
      const postsCol = await mongo.getCollection('posts');
      if (postsCol) await postsCol.insertOne(post);
      db.posts.unshift(post);
      void typesenseClient.indexPost(post);
      if (invalidateFeedCache) await invalidateFeedCache();
      const [enriched] = await enrichPosts([serializePost(post)], req.user.id);
      return res.status(201).json({ post_id: post.id, ...mobilePost(enriched) });
    } catch (err) {
      return next(err);
    }
  });

  // POST /posts/:id/like — toggle like, returns updated counts.
  router.post('/posts/:id/like', mobileAuth, async (req, res, next) => {
    try {
      const postId = String(req.params.id);
      const post = await findPostById(postId);
      if (!post) return res.status(404).json({ error: 'Post not found' });
      const userId = req.user.id;

      const likesCol = await mongo.getCollection('likes');
      let liked;
      if (likesCol) {
        const existing = await likesCol.findOne({ post_id: postId, user_id: userId });
        if (existing) { await likesCol.deleteOne({ _id: existing._id }); liked = false; }
        else { await likesCol.insertOne({ post_id: postId, user_id: userId, created_at: nowIso() }); liked = true; }
      } else {
        const idx = db.likes.findIndex((l) => l.post_id === postId && l.user_id === userId);
        if (idx !== -1) { db.likes.splice(idx, 1); liked = false; }
        else { db.likes.push({ post_id: postId, user_id: userId, created_at: nowIso() }); liked = true; }
      }
      const eng = await getPostEngagement(postId, userId);
      if (invalidateFeedCache) await invalidateFeedCache();

      if (liked && post.author_id && post.author_id !== userId && emitToUser) {
        try {
          emitToUser(post.author_id, 'notification:new', {
            id: crypto.randomUUID(), type: 'like', post_id: postId,
            from_user_id: userId, from_username: req.user.username,
            message: `@${req.user.username || 'someone'} liked your post`, created_at: nowIso(), read: false,
          });
        } catch (_) { /* ignore */ }
      }
      return res.json({ ok: true, liked, liked_by_me: liked, likes_count: eng.likesCount });
    } catch (err) {
      return next(err);
    }
  });

  // GET /posts/:id/comments (alias: /posts/:id/comment)
  const listComments = async (req, res, next) => {
    try {
      const postId = String(req.params.id);
      const limit = Math.max(1, Math.min(200, Number(req.query.limit) || 100));
      const commentsCol = await mongo.getCollection('comments');
      let rows;
      if (commentsCol) rows = await commentsCol.find({ post_id: postId }).sort({ created_at: 1 }).limit(limit).toArray();
      else rows = db.comments.filter((c) => c.post_id === postId).sort((a, b) => String(a.created_at).localeCompare(String(b.created_at))).slice(0, limit);
      return res.json({ comments: rows.map(serializeComment).map(mobileComment) });
    } catch (err) {
      return next(err);
    }
  };

  // POST /posts/:id/comments (alias: /posts/:id/comment)
  const addComment = async (req, res, next) => {
    try {
      const postId = String(req.params.id);
      const text = String(req.body?.text || req.body?.content || '').trim();
      if (!text) return res.status(400).json({ error: 'Comment text is required' });
      const post = await findPostById(postId);
      if (!post) return res.status(404).json({ error: 'Post not found' });

      const comment = {
        id: crypto.randomUUID(),
        post_id: postId,
        content: text,
        author_id: req.user.id,
        author_username: req.user.username || (req.user.email || '').split('@')[0] || 'user',
        author_name: req.user.name || req.user.full_name || req.user.username,
        author_avatar: req.user.avatar || null,
        author_verified: !!req.user.verified,
        created_at: nowIso(),
        likesCount: 0,
      };
      const commentsCol = await mongo.getCollection('comments');
      if (commentsCol) await commentsCol.insertOne(comment);
      db.comments.push(comment);
      if (invalidateFeedCache) await invalidateFeedCache();

      if (post.author_id && post.author_id !== req.user.id && emitToUser) {
        try {
          emitToUser(post.author_id, 'notification:new', {
            id: crypto.randomUUID(), type: 'comment', post_id: postId,
            from_user_id: req.user.id, from_username: req.user.username,
            message: `@${req.user.username || 'someone'} commented on your post`, created_at: nowIso(), read: false,
          });
        } catch (_) { /* ignore */ }
      }
      return res.status(201).json({ comment: mobileComment(serializeComment(comment)) });
    } catch (err) {
      return next(err);
    }
  };

  // Register both plural and singular ("/comment") so either client path works.
  router.get(['/posts/:id/comments', '/posts/:id/comment'], mobileAuth, listComments);
  router.post(['/posts/:id/comments', '/posts/:id/comment'], mobileAuth, addComment);
};
