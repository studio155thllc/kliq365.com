'use strict';

const express = require('express');
const crypto = require('crypto');
const { formatMobilePost } = require('../../utils/mobileHelpers');
const typesenseClient = require('../../utils/typesenseClient');

function createFeedRouter(deps) {
  const router = express.Router();
  const {
    mongo,
    db,
    requireAuth,
    writeLimit,
    loadFeedPage,
    enrichPosts,
    derivePostMedia,
    inferMediaType,
    serializePost,
    invalidateFeedCache,
    metricsInc,
    findPostById,
    getPostEngagement,
    serializeComment,
    emitToUser,
  } = deps;

  router.get('/', ...requireAuth, async (req, res, next) => {
    try {
      const limit = Math.max(1, Math.min(50, Number(req.query.limit) || 20));
      const page = Math.max(1, Number(req.query.page) || 1);
      let cursor = req.query.cursor ? String(req.query.cursor) : null;
      if (!cursor && page > 1) {
        let skipped = 0;
        let next = null;
        while (skipped < (page - 1) * limit) {
          const chunk = await loadFeedPage(limit, next, req.userId);
          skipped += chunk.posts.length;
          next = chunk.nextCursor;
          if (!next || chunk.posts.length < limit) break;
        }
        cursor = next;
      }
      const payload = await loadFeedPage(limit, cursor, req.userId);
      const posts = payload.posts.map((p) => formatMobilePost(p, derivePostMedia, inferMediaType));
      const nextCursor = payload.nextCursor || null;
      return res.json({
        posts,
        next_page_cursor: nextCursor,
        next_cursor: nextCursor,
        has_more: Boolean(nextCursor),
      });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/', ...requireAuth, writeLimit, async (req, res, next) => {
    try {
      const title = String(req.body?.title || '').slice(0, 200);
      const content = String(req.body?.content || req.body?.text || '');
      const media = Array.isArray(req.body?.media) ? req.body.media : [];
      const post = {
        id: crypto.randomUUID(),
        title,
        content,
        text: content,
        media,
        visibility: 'public',
        created_at: new Date().toISOString(),
        author_id: req.user.id,
        author_email: req.user.email,
        author_name: req.user.name || req.user.full_name,
        author_username: req.user.username || (req.user.email || '').split('@')[0] || 'user',
        author_avatar: req.user.avatar || null,
        author_verified: !!req.user.verified,
      };

      void typesenseClient.indexPost(post);
      const postsCol = await mongo.getCollection('posts');
      if (postsCol) {
        await postsCol.insertOne(post);
        db.posts.unshift(post);
      } else {
        db.posts.unshift(post);
      }
      metricsInc('posts_created');
      await invalidateFeedCache();
      const [enriched] = await enrichPosts([serializePost(post)], req.user.id);
      return res.status(201).json({
        post_id: post.id,
        ...formatMobilePost(enriched, derivePostMedia, inferMediaType),
      });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/:id', ...requireAuth, async (req, res, next) => {
    try {
      const postId = String(req.params.id);
      const post = await findPostById(postId);
      if (!post) return res.status(404).json({ error: 'Post not found' });
      const [enriched] = await enrichPosts([serializePost(post)], req.user.id);
      return res.json(formatMobilePost(enriched, derivePostMedia, inferMediaType));
    } catch (err) {
      return next(err);
    }
  });

  router.post('/:id/like', ...requireAuth, writeLimit, async (req, res, next) => {
    try {
      const postId = String(req.params.id);
      const post = await findPostById(postId);
      if (!post) return res.status(404).json({ message: 'Post not found' });
      const userId = req.user.id;

      const likesCol = await mongo.getCollection('likes');
      let liked;
      if (likesCol) {
        const existing = await likesCol.findOne({ post_id: postId, user_id: userId });
        if (existing) {
          await likesCol.deleteOne({ _id: existing._id });
          liked = false;
        } else {
          await likesCol.insertOne({
            post_id: postId,
            user_id: userId,
            created_at: new Date().toISOString(),
          });
          liked = true;
        }
      } else {
        const idx = db.likes.findIndex((l) => l.post_id === postId && l.user_id === userId);
        if (idx !== -1) {
          db.likes.splice(idx, 1);
          liked = false;
        } else {
          db.likes.push({ post_id: postId, user_id: userId, created_at: new Date().toISOString() });
          liked = true;
        }
      }

      const eng = await getPostEngagement(postId, userId);
      await invalidateFeedCache();

      if (liked && post.author_id && post.author_id !== userId) {
        try {
          emitToUser(post.author_id, 'notification:new', {
            id: crypto.randomUUID(),
            type: 'like',
            post_id: postId,
            from_user_id: userId,
            from_username: req.user.username,
            message: `@${req.user.username || 'someone'} liked your post`,
            created_at: new Date().toISOString(),
            read: false,
          });
        } catch (_) {
          /* ignore */
        }
      }

      const [enrichedPost] = await enrichPosts([serializePost(post)], userId);
      return res.json({
        ...formatMobilePost(enrichedPost, derivePostMedia, inferMediaType),
        liked,
        likes_count: eng.likesCount,
      });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/:id/unlike', ...requireAuth, writeLimit, async (req, res, next) => {
    try {
      const postId = String(req.params.id);
      const userId = req.user.id;
      const likesCol = await mongo.getCollection('likes');
      if (likesCol) {
        await likesCol.deleteOne({ post_id: postId, user_id: userId });
      } else {
        const idx = db.likes.findIndex((l) => l.post_id === postId && l.user_id === userId);
        if (idx !== -1) db.likes.splice(idx, 1);
      }
      await invalidateFeedCache();
      return res.json({ ok: true });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/:id/comments', ...requireAuth, async (req, res, next) => {
    try {
      const postId = String(req.params.id);
      const limit = Math.max(1, Math.min(200, Number(req.query.limit) || 100));
      const commentsCol = await mongo.getCollection('comments');
      let rows;
      if (commentsCol) {
        rows = await commentsCol.find({ post_id: postId }).sort({ created_at: 1 }).limit(limit).toArray();
      } else {
        rows = db.comments
          .filter((c) => c.post_id === postId)
          .sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)))
          .slice(0, limit);
      }
      const comments = rows.map(serializeComment);
      return res.json({ comments });
    } catch (err) {
      return next(err);
    }
  });

  async function createCommentHandler(req, res, next) {
    try {
      const postId = String(req.params.id);
      const text = String(req.body?.text || req.body?.content || '').trim();
      if (!text) return res.status(400).json({ message: 'Comment text is required' });
      const post = await findPostById(postId);
      if (!post) return res.status(404).json({ message: 'Post not found' });

      const comment = {
        id: crypto.randomUUID(),
        post_id: postId,
        content: text,
        author_id: req.user.id,
        author_username: req.user.username || (req.user.email || '').split('@')[0] || 'user',
        author_name: req.user.name || req.user.full_name || req.user.username,
        author_avatar: req.user.avatar || null,
        author_verified: !!req.user.verified,
        created_at: new Date().toISOString(),
        likesCount: 0,
      };

      const commentsCol = await mongo.getCollection('comments');
      if (commentsCol) await commentsCol.insertOne(comment);
      db.comments.push(comment);
      await invalidateFeedCache();

      return res.status(201).json({ comment: serializeComment(comment) });
    } catch (err) {
      return next(err);
    }
  }

  router.post('/:id/comments', ...requireAuth, writeLimit, createCommentHandler);
  /** Singular alias — some clients POST to /comment instead of /comments */
  router.post('/:id/comment', ...requireAuth, writeLimit, createCommentHandler);

  return router;
}

module.exports = createFeedRouter;
