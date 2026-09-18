'use strict';

const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { RtcTokenBuilder, RtcRole } = require('agora-token');
const typesense = require('./typesense');
const authTokens = require('./authTokens');
const mobileDeviceRegistry = require('./mobileDeviceRegistry');

const AGORA_TOKEN_EXPIRE_SEC = 3600;

function parseSemver(v) {
  const parts = String(v || '0.0.0')
    .trim()
    .replace(/^v/i, '')
    .split('.')
    .map((n) => parseInt(n, 10) || 0);
  return [parts[0] || 0, parts[1] || 0, parts[2] || 0];
}

function compareSemver(a, b) {
  const va = parseSemver(a);
  const vb = parseSemver(b);
  for (let i = 0; i < 3; i += 1) {
    if (va[i] > vb[i]) return 1;
    if (va[i] < vb[i]) return -1;
  }
  return 0;
}

function mobileHeaders(req) {
  return {
    deviceId: req.headers['x-device-id'] ? String(req.headers['x-device-id']) : null,
    appVersion: req.headers['x-app-version'] ? String(req.headers['x-app-version']) : null,
    platform: req.headers['x-platform'] ? String(req.headers['x-platform']).toLowerCase() : null,
  };
}

function formatMobileMedia(post, derivePostMedia, inferMediaType) {
  const arr = Array.isArray(post.media) ? post.media : post.media ? [post.media] : [];
  if (!arr.length) {
    const { mediaUrl, mediaType } = derivePostMedia(post);
    if (!mediaUrl) return [];
    return [{ type: mediaType || 'image', url: mediaUrl, thumbnail_url: mediaUrl }];
  }
  return arr.map((item) => {
    if (typeof item === 'string') {
      const type = inferMediaType(item);
      return { type, url: item, thumbnail_url: item };
    }
    const url = item.url || item.src || item.uri || '';
    const type = item.type || inferMediaType(url, item.mediaType);
    return {
      type: type === 'video' ? 'video' : 'image',
      url,
      thumbnail_url: item.thumbnail_url || item.thumbnail || url,
    };
  });
}

function formatMobilePost(post, derivePostMedia, inferMediaType) {
  const author = post.author || {};
  return {
    id: String(post.id),
    title: post.title || '',
    content: post.text || post.content || '',
    author: {
      id: author.id || post.author_id || '',
      username: author.username || post.author_username || '',
      avatar: author.avatar || author.avatarUrl || post.author_avatar || '',
      verified: !!(author.verified || post.author_verified),
    },
    likes_count: Number(post.likesCount ?? post.likes_count ?? 0),
    comments_count: Number(post.commentsCount ?? post.comments_count ?? 0),
    media: formatMobileMedia(post, derivePostMedia, inferMediaType),
    created_at: post.createdAt || post.created_at,
  };
}

function threadIdToUsername(threadId) {
  const raw = String(threadId || '').trim();
  if (raw.startsWith('thread-')) return raw.slice('thread-'.length);
  return raw.replace(/^@/, '');
}

function platformVersionConfig(platform) {
  const p = platform === 'android' ? 'ANDROID' : 'IOS';
  return {
    latest: process.env[`MOBILE_${p}_LATEST_VERSION`] || process.env.MOBILE_LATEST_VERSION || '1.0.0',
    min: process.env[`MOBILE_${p}_MIN_VERSION`] || process.env.MOBILE_MIN_VERSION || '1.0.0',
    updateUrl:
      process.env[`MOBILE_${p}_UPDATE_URL`] ||
      (platform === 'android'
        ? 'https://play.google.com/store/apps/details?id=com.kliq365.app'
        : 'https://apps.apple.com/app/kliq365'),
    changelog: process.env.MOBILE_CHANGELOG || 'Bug fixes and performance improvements.',
  };
}

function registerMobileRoutes(app, deps) {
  const {
    mongo,
    db,
    jwt,
    jwtSecret,
    authMiddleware,
    authLimit,
    writeLimit,
    findUserDocByEmail,
    findUserDocById,
    findUserDocByUsername,
    loadFeedPage,
    enrichPosts,
    derivePostMedia,
    inferMediaType,
    serializePost,
    invalidateFeedCache,
    metricsInc,
    messagesStore,
    callsAndPush,
    emitToUser,
    buildUserProfile,
    sentryCapture,
    typesenseSearch,
  } = deps;

  async function authenticateUser(email, password) {
    const emailNorm = String(email || '').trim().toLowerCase();
    if (!emailNorm || !password) return null;
    const user = await findUserDocByEmail(emailNorm);
    if (!user || !(await bcrypt.compare(password, user.password))) return null;
    return user;
  }

  async function mobileLoginHandler(req, res) {
    try {
      const { email, password, device_id: deviceId, app_version: appVersion, platform } = req.body || {};
      const user = await authenticateUser(email, password);
      if (!user) return res.status(401).json({ message: 'Invalid credentials' });

      const refreshToken = authTokens.createRefreshToken();
      await authTokens.storeRefreshToken(mongo, {
        userId: user.id,
        deviceId: deviceId || mobileHeaders(req).deviceId || 'unknown',
        refreshToken,
        platform: platform || mobileHeaders(req).platform,
        appVersion: appVersion || mobileHeaders(req).appVersion,
      });

      const token = authTokens.issueAccessToken(jwt, jwtSecret, user.id);
      return res.json({
        token,
        refresh_token: refreshToken,
        user: authTokens.sanitizeUser(user),
        expires_in: authTokens.ACCESS_EXPIRES_SEC,
      });
    } catch (err) {
      return res.status(500).json({ message: err.message });
    }
  }

  app.post('/api/mobile/auth/login', authLimit, mobileLoginHandler);

  app.post('/api/mobile/auth/refresh', authLimit, async (req, res) => {
    try {
      const refreshToken = String(req.body?.refresh_token || '').trim();
      if (!refreshToken) return res.status(400).json({ message: 'refresh_token required' });

      const row = await authTokens.findRefreshToken(mongo, refreshToken);
      if (!row) return res.status(401).json({ message: 'Invalid refresh token' });

      const usersCol = await mongo.getCollection('users');
      let user = null;
      if (usersCol) user = await usersCol.findOne({ id: row.user_id });
      else user = db.users.find((u) => u.id === row.user_id) || null;
      if (!user) return res.status(401).json({ message: 'User not found' });

      const token = authTokens.issueAccessToken(jwt, jwtSecret, user.id);
      return res.json({ token, expires_in: authTokens.ACCESS_EXPIRES_SEC });
    } catch (err) {
      return res.status(500).json({ message: err.message });
    }
  });

  app.post('/api/mobile/auth/logout', authMiddleware, async (req, res) => {
    try {
      const deviceId = String(req.body?.device_id || mobileHeaders(req).deviceId || '').trim();
      const refreshToken = String(req.body?.refresh_token || '').trim();
      if (refreshToken) await authTokens.revokeRefreshToken(mongo, refreshToken);
      if (deviceId) {
        await authTokens.revokeDeviceTokens(mongo, req.user.id, deviceId);
        await mobileDeviceRegistry.deleteMobileDevice(mongo, req.user.id, deviceId);
      }
      return res.json({ ok: true });
    } catch (err) {
      return res.status(500).json({ message: err.message });
    }
  });

  app.post('/api/mobile/device/register', authMiddleware, async (req, res) => {
    const result = await mobileDeviceRegistry.registerMobileDevice(mongo, req.user.id, req.body || {});
    if (!result.ok) return res.status(400).json({ message: result.error });
    return res.json({ device_id: result.device_id, registered_at: result.registered_at });
  });

  app.delete('/api/mobile/device/:device_id', authMiddleware, async (req, res) => {
    const result = await mobileDeviceRegistry.deleteMobileDevice(mongo, req.user.id, req.params.device_id);
    if (!result.ok) {
      const status = result.error === 'not_found' ? 404 : 400;
      return res.status(status).json({ message: result.error });
    }
    await authTokens.revokeDeviceTokens(mongo, req.user.id, req.params.device_id);
    return res.json({ ok: true });
  });

  app.get('/api/mobile/app/version', async (req, res) => {
    const platform = String(req.query.platform || 'ios').toLowerCase();
    const current = String(req.query.current_version || '0.0.0');
    const cfg = platformVersionConfig(platform);
    const updateRequired = compareSemver(current, cfg.latest) < 0;
    return res.json({
      latest_version: cfg.latest,
      update_required: updateRequired,
      update_url: cfg.updateUrl,
      changelog: cfg.changelog,
    });
  });

  app.get('/api/mobile/app/update-required', async (req, res) => {
    const platform = String(req.query.platform || 'ios').toLowerCase();
    const current = String(req.query.current_version || '0.0.0');
    const cfg = platformVersionConfig(platform);
    const belowMin = compareSemver(current, cfg.min) < 0;
    return res.json({
      required: belowMin,
      force_update: belowMin,
      min_version: cfg.min,
      latest_version: cfg.latest,
      update_url: cfg.updateUrl,
    });
  });

  app.get('/api/mobile/posts', authMiddleware, async (req, res) => {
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
      return res.json({
        posts,
        next_page_cursor: payload.nextCursor || null,
      });
    } catch (err) {
      return res.status(500).json({ message: err.message });
    }
  });

  app.post('/api/mobile/posts', authMiddleware, writeLimit, async (req, res) => {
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

      void typesenseSearch.indexPost(post);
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
      return res.status(500).json({ message: err.message });
    }
  });

  app.get('/api/mobile/search', authMiddleware, async (req, res) => {
    try {
      const q = String(req.query.q || '').trim();
      const type = String(req.query.type || 'posts').toLowerCase();
      const { posts: feedPosts } = await loadFeedPage(200, null, req.userId);
      const hit = (...fields) =>
        !q || fields.some((f) => String(f || '').toLowerCase().includes(q.toLowerCase()));

      let posts = [];
      if (type === 'posts' || type === 'all') {
        posts = feedPosts.filter((p) => hit(p.text, p.content, p.author?.username));
        const tsPostIds = await typesense.searchIds('posts', q, 'text,author_username', 50);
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
        let people = [];
        if (usersCol) {
          people = await usersCol.find({}).limit(200).toArray();
        } else {
          people = db.users;
        }
        people = people.filter((u) => hit(u.username, u.name, u.full_name, u.bio)).slice(0, 20);
        const tsUserIds = await typesense.searchIds('users', q, 'username,name,bio', 20);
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
      return res.status(500).json({ message: err.message });
    }
  });

  app.get('/api/mobile/messages/threads', authMiddleware, async (req, res) => {
    try {
      const page = Math.max(1, Number(req.query.page) || 1);
      const limit = Math.max(1, Math.min(50, Number(req.query.limit) || 20));
      const all = await messagesStore.listThreads(req.userId, req.user.username, findUserDocByUsername);
      const start = (page - 1) * limit;
      const slice = all.slice(start, start + limit);
      const threads = slice.map((t) => ({
        id: t.id || `thread-${t.username}`,
        recipient: {
          id: t.peer_id || '',
          username: t.username,
          avatar: t.avatar || '',
          name: t.user || t.username,
        },
        last_message: t.lastMessage || '',
        unread_count: Number(t.unread || 0),
        updated_at: t.time,
      }));
      return res.json({ threads, page, limit, total: all.length });
    } catch (err) {
      return res.status(500).json({ message: err.message });
    }
  });

  app.post('/api/mobile/messages/:thread_id/send', authMiddleware, writeLimit, async (req, res) => {
    try {
      const peerUsername = threadIdToUsername(req.params.thread_id);
      const recipient = await findUserDocByUsername(peerUsername);
      if (!recipient) return res.status(404).json({ message: 'User not found' });
      const message = await messagesStore.sendDirectMessage({
        sender: req.user,
        recipient,
        text: req.body?.text || req.body?.message || '',
      });
      emitToUser(recipient.id, 'message:new', message);
      return res.status(201).json({
        message_id: message.id,
        sent_at: message.created_at,
        message,
      });
    } catch (err) {
      return res.status(err.status || 500).json({ message: err.message });
    }
  });

  app.post('/api/mobile/calls/token', authMiddleware, authLimit, (req, res) => {
    const appId = process.env.AGORA_APP_ID;
    const appCertificate = process.env.AGORA_APP_CERTIFICATE;
    if (!appId || !appCertificate) {
      return res.status(503).json({
        error: 'Agora not configured',
        message: 'Set AGORA_APP_ID and AGORA_APP_CERTIFICATE.',
      });
    }
    const channel = req.body?.channel || req.query.channel || 'kliq365-live';
    const uid = parseInt(req.body?.uid || req.query.uid || '0', 10) || Math.floor(Math.random() * 100000);
    const roleStr = String(req.body?.role || req.query.role || 'subscriber').toLowerCase();
    const role = roleStr === 'publisher' ? RtcRole.PUBLISHER : RtcRole.SUBSCRIBER;
    try {
      const token = RtcTokenBuilder.buildTokenWithUid(
        appId,
        appCertificate,
        String(channel),
        uid,
        role,
        AGORA_TOKEN_EXPIRE_SEC,
      );
      return res.json({
        token,
        uid,
        channel: String(channel),
        appId,
        expire: AGORA_TOKEN_EXPIRE_SEC,
      });
    } catch (err) {
      return res.status(500).json({ message: err.message || 'Token generation failed' });
    }
  });

  app.get('/api/mobile/calls/incoming', authMiddleware, async (req, res) => {
    try {
      const incoming = await callsAndPush.getIncomingForCallee(req.user.id);
      const mapped = await Promise.all(
        (incoming || []).map(async (call) => {
          let caller = null;
          if (call.callerId) {
            const usersCol = await mongo.getCollection('users');
            caller = usersCol ? await usersCol.findOne({ id: call.callerId }) : db.users.find((u) => u.id === call.callerId);
          }
          return {
            call_id: call.callId,
            channel: call.channelName,
            caller: {
              id: call.callerId,
              username: caller?.username || '',
              avatar: caller?.avatar || '',
              name: call.callerName || caller?.name || caller?.username || 'Someone',
            },
            expires_at: new Date((call.createdAt || Date.now()) + 90_000).toISOString(),
          };
        }),
      );
      return res.json({ incoming: mapped });
    } catch (err) {
      return res.status(500).json({ message: err.message });
    }
  });

  app.post('/api/mobile/analytics/track', authMiddleware, writeLimit, async (req, res) => {
    try {
      const { event, resource_id: resourceId, device_id: deviceId, app_version: appVersion } = req.body || {};
      if (!event) return res.status(400).json({ message: 'event required' });
      const doc = {
        id: crypto.randomUUID(),
        event: String(event),
        resource_id: resourceId ? String(resourceId) : null,
        user_id: req.user.id,
        device_id: deviceId || mobileHeaders(req).deviceId,
        app_version: appVersion || mobileHeaders(req).appVersion,
        platform: mobileHeaders(req).platform,
        created_at: new Date().toISOString(),
      };
      const col = await mongo.getCollection('analytics_events');
      if (col) await col.insertOne(doc);
      else db.analyticsEvents = db.analyticsEvents || [];
      db.analyticsEvents.unshift(doc);
      metricsInc('mobile_analytics_events');
      return res.json({ ok: true });
    } catch (err) {
      return res.status(500).json({ message: err.message });
    }
  });

  app.post('/api/mobile/analytics/crash', authLimit, async (req, res) => {
    try {
      const {
        error_message: errorMessage,
        stack_trace: stackTrace,
        app_version: appVersion,
        platform,
        device_id: deviceId,
      } = req.body || {};
      const err = new Error(String(errorMessage || 'Mobile crash report'));
      err.stack = String(stackTrace || err.stack);
      sentryCapture(err, {
        source: 'mobile_crash',
        app_version: appVersion,
        platform,
        device_id: deviceId,
      });
      return res.json({ ok: true, captured: true });
    } catch (err) {
      return res.status(500).json({ message: err.message });
    }
  });

  app.get('/api/mobile/config', async (req, res) => {
    const host =
      process.env.API_PUBLIC_URL ||
      (process.env.RAILWAY_PUBLIC_DOMAIN ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}` : null) ||
      `${req.protocol}://${req.get('host')}`;
    const apiUrl = String(host).replace(/\/$/, '');
    const wsUrl = apiUrl.replace(/^http/, 'ws');
    const platform = String(req.query.platform || mobileHeaders(req).platform || 'ios').toLowerCase();
    const cfg = platformVersionConfig(platform);
    return res.json({
      api_url: apiUrl,
      ws_url: wsUrl,
      socket_path: '/socket.io',
      agora_app_id: process.env.AGORA_APP_ID || null,
      features: {
        video_calls: Boolean(process.env.AGORA_APP_ID),
        communities: process.env.MOBILE_FEATURE_COMMUNITIES !== 'false',
        marketplace: process.env.MOBILE_FEATURE_MARKETPLACE === 'true',
        live_streaming: process.env.MOBILE_FEATURE_LIVE !== 'false',
        messaging: true,
      },
      version_min: cfg.min,
      latest_version: cfg.latest,
    });
  });
}

module.exports = { registerMobileRoutes };
