'use strict';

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

module.exports = {
  parseSemver,
  compareSemver,
  mobileHeaders,
  formatMobileMedia,
  formatMobilePost,
  threadIdToUsername,
  platformVersionConfig,
};
