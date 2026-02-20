/**
 * Kliq365 PeerTube Integration Server
 * Proprietary Software - Copyright © 2026 Kliq365.com
 * All Rights Reserved
 * 
 * This software is the property of Kliq365.com and is protected by
 * copyright law. Unauthorized copying, distribution, or modification
 * is strictly prohibited.
 */

require('dotenv').config();
const express = require('express');
const axios = require('axios');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');
const compression = require('compression');
const config = require('./kliq365-config');
const Kliq365PeerTubeAuth = require('./kliq365-auth');
const Kliq365Cache = require('./kliq365-cache');
const Kliq365Analytics = require('./kliq365-analytics');

const app = express();

// Initialize modules
const auth = new Kliq365PeerTubeAuth(
  config.peertube.instanceUrl,
  process.env.KLIQ365_PEERTUBE_USERNAME,
  process.env.KLIQ365_PEERTUBE_PASSWORD
);

const cache = new Kliq365Cache(config.cache);
const analytics = new Kliq365Analytics(config.analytics);

// Security middleware
app.use(helmet({
  contentSecurityPolicy: config.security.contentSecurityPolicy
}));

// CORS configuration
app.use(cors({
  origin: config.api.corsOrigins,
  credentials: true,
  optionsSuccessStatus: 200
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: config.api.rateLimit.windowMs,
  max: config.api.rateLimit.maxRequests,
  message: {
    error: 'Too many requests from this IP',
    message: 'Please try again later'
  }
});
app.use('/api/', limiter);

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Compression
app.use(compression());

// Logging
if (config.logging.level !== 'none') {
  app.use(morgan(config.logging.format));
}

// Custom middleware
app.use((req, res, next) => {
  req.kliq365 = {
    startTime: Date.now(),
    requestId: generateRequestId(),
    analytics: analytics
  };
  res.setHeader('X-Powered-By', 'Kliq365 Video Platform');
  res.setHeader('X-Request-ID', req.kliq365.requestId);
  next();
});

// Authentication middleware
async function requireAuth(req, res, next) {
  try {
    await auth.ensureValidToken();
    req.auth = auth;
    next();
  } catch (error) {
    console.error('Authentication error:', error.message);
    res.status(401).json({
      success: false,
      error: 'Authentication required',
      message: 'Please authenticate to access this resource'
    });
  }
}

// Analytics middleware
function trackAnalytics(eventType) {
  return async (req, res, next) => {
    const originalJson = res.json.bind(res);
    res.json = function(data) {
      if (data.success && config.features.enableAnalytics) {
        analytics.track(eventType, {
          requestId: req.kliq365.requestId,
          path: req.path,
          method: req.method,
          duration: Date.now() - req.kliq365.startTime,
          data: data
        });
      }
      return originalJson(data);
    };
    next();
  };
}

// ============================================================================
// PUBLIC API ENDPOINTS
// ============================================================================

/**
 * Health check and system status
 */
app.get('/health', (req, res) => {
  res.json({
    success: true,
    service: config.app.name,
    version: config.app.version,
    status: 'operational',
    authenticated: auth.isAuthenticated(),
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    copyright: config.app.copyright
  });
});

/**
 * Get application configuration (public info only)
 */
app.get('/api/config', (req, res) => {
  res.json({
    success: true,
    data: {
      app: {
        name: config.app.name,
        version: config.app.version,
        website: config.app.website
      },
      branding: config.branding,
      features: config.features,
      video: {
        defaultPageSize: config.video.defaultPageSize,
        maxPageSize: config.video.maxPageSize,
        enabledCategories: config.video.enabledCategories
      }
    }
  });
});

/**
 * Get all videos with advanced filtering
 */
app.get('/api/videos', trackAnalytics('videos_list'), async (req, res) => {
  try {
    const cacheKey = `videos:${JSON.stringify(req.query)}`;
    const cached = cache.get(cacheKey);
    
    if (cached) {
      return res.json({
        success: true,
        cached: true,
        ...cached
      });
    }

    const {
      page = 1,
      count = config.video.defaultPageSize,
      sort = config.video.defaultSort,
      categoryOneOf,
      languageOneOf,
      tagsOneOf,
      nsfw,
      isLive
    } = req.query;

    const params = {
      start: (page - 1) * Math.min(count, config.video.maxPageSize),
      count: Math.min(count, config.video.maxPageSize),
      sort
    };

    if (categoryOneOf) params.categoryOneOf = categoryOneOf;
    if (languageOneOf) params.languageOneOf = languageOneOf;
    if (tagsOneOf) params.tagsOneOf = tagsOneOf;
    if (nsfw !== undefined) params.nsfw = nsfw;
    if (isLive !== undefined) params.isLive = isLive;

    const response = await axios.get(
      `${config.peertube.instanceUrl}/api/v1/videos`,
      { params, timeout: config.peertube.timeout }
    );

    const result = {
      data: response.data.data.map(video => enrichVideoData(video)),
      total: response.data.total,
      page: parseInt(page),
      totalPages: Math.ceil(response.data.total / count),
      pageSize: parseInt(count)
    };

    cache.set(cacheKey, result, config.cache.ttl.videos);

    res.json({ success: true, ...result });
  } catch (error) {
    handleError(res, error, 'Failed to fetch videos');
  }
});

/**
 * Get single video by UUID
 */
app.get('/api/videos/:uuid', trackAnalytics('video_view'), async (req, res) => {
  try {
    const cacheKey = `video:${req.params.uuid}`;
    const cached = cache.get(cacheKey);

    if (cached) {
      return res.json({
        success: true,
        cached: true,
        data: cached
      });
    }

    const response = await axios.get(
      `${config.peertube.instanceUrl}/api/v1/videos/${req.params.uuid}`,
      { timeout: config.peertube.timeout }
    );

    const enriched = enrichVideoData(response.data);
    cache.set(cacheKey, enriched, config.cache.ttl.video);

    // Track video view
    if (config.features.enableAnalytics) {
      analytics.trackVideoView(req.params.uuid, enriched);
    }

    res.json({
      success: true,
      data: enriched
    });
  } catch (error) {
    handleError(res, error, 'Video not found', 404);
  }
});

/**
 * Search videos with advanced options
 */
app.get('/api/videos/search', trackAnalytics('video_search'), async (req, res) => {
  try {
    const {
      query,
      page = 1,
      count = config.video.defaultPageSize,
      categoryOneOf,
      durationMin,
      durationMax,
      sort = '-match'
    } = req.query;

    if (!query) {
      return res.status(400).json({
        success: false,
        error: 'Search query is required'
      });
    }

    const params = {
      search: query,
      start: (page - 1) * count,
      count: Math.min(count, config.video.maxPageSize),
      sort
    };

    if (categoryOneOf) params.categoryOneOf = categoryOneOf;
    if (durationMin) params.durationMin = durationMin;
    if (durationMax) params.durationMax = durationMax;

    const response = await axios.get(
      `${config.peertube.instanceUrl}/api/v1/search/videos`,
      { params, timeout: config.peertube.timeout }
    );

    res.json({
      success: true,
      data: response.data.data.map(video => enrichVideoData(video)),
      total: response.data.total,
      page: parseInt(page),
      query: query
    });
  } catch (error) {
    handleError(res, error, 'Search failed');
  }
});

/**
 * Get trending videos
 */
app.get('/api/videos/trending', trackAnalytics('trending_videos'), async (req, res) => {
  try {
    const cacheKey = `trending:${JSON.stringify(req.query)}`;
    const cached = cache.get(cacheKey);

    if (cached) {
      return res.json({ success: true, cached: true, ...cached });
    }

    const { page = 1, count = config.video.defaultPageSize } = req.query;

    const response = await axios.get(
      `${config.peertube.instanceUrl}/api/v1/videos`,
      {
        params: {
          start: (page - 1) * count,
          count: Math.min(count, config.video.maxPageSize),
          sort: '-trending'
        },
        timeout: config.peertube.timeout
      }
    );

    const result = {
      data: response.data.data.map(video => enrichVideoData(video)),
      total: response.data.total,
      page: parseInt(page)
    };

    cache.set(cacheKey, result, config.cache.ttl.videos);

    res.json({ success: true, ...result });
  } catch (error) {
    handleError(res, error, 'Failed to fetch trending videos');
  }
});

/**
 * Get video recommendations
 */
app.get('/api/videos/:uuid/recommendations', async (req, res) => {
  try {
    if (!config.features.enableRecommendations) {
      return res.status(403).json({
        success: false,
        error: 'Recommendations are disabled'
      });
    }

    const response = await axios.get(
      `${config.peertube.instanceUrl}/api/v1/videos/${req.params.uuid}/watching`,
      { timeout: config.peertube.timeout }
    );

    res.json({
      success: true,
      data: response.data.data?.map(video => enrichVideoData(video)) || []
    });
  } catch (error) {
    handleError(res, error, 'Failed to fetch recommendations');
  }
});

/**
 * Get categories
 */
app.get('/api/categories', async (req, res) => {
  try {
    const cacheKey = 'categories';
    const cached = cache.get(cacheKey);

    if (cached) {
      return res.json({ success: true, cached: true, data: cached });
    }

    const response = await axios.get(
      `${config.peertube.instanceUrl}/api/v1/videos/categories`,
      { timeout: config.peertube.timeout }
    );

    // Filter by enabled categories
    const filtered = Object.fromEntries(
      Object.entries(response.data).filter(([id]) =>
        config.video.enabledCategories.includes(parseInt(id))
      )
    );

    cache.set(cacheKey, filtered, config.cache.ttl.categories);

    res.json({ success: true, data: filtered });
  } catch (error) {
    handleError(res, error, 'Failed to fetch categories');
  }
});

/**
 * Get languages
 */
app.get('/api/languages', async (req, res) => {
  try {
    const response = await axios.get(
      `${config.peertube.instanceUrl}/api/v1/videos/languages`,
      { timeout: config.peertube.timeout }
    );

    res.json({ success: true, data: response.data });
  } catch (error) {
    handleError(res, error, 'Failed to fetch languages');
  }
});

// ============================================================================
// AUTHENTICATED ENDPOINTS
// ============================================================================

/**
 * Get user's channels
 */
app.get('/api/user/channels', requireAuth, async (req, res) => {
  try {
    const response = await axios.get(
      `${config.peertube.instanceUrl}/api/v1/accounts/${process.env.KLIQ365_PEERTUBE_USERNAME}/video-channels`,
      { headers: auth.getAuthHeaders(), timeout: config.peertube.timeout }
    );

    res.json({
      success: true,
      data: response.data.data
    });
  } catch (error) {
    handleError(res, error, 'Failed to fetch channels');
  }
});

/**
 * Get user profile
 */
app.get('/api/user/profile', requireAuth, async (req, res) => {
  try {
    const response = await axios.get(
      `${config.peertube.instanceUrl}/api/v1/users/me`,
      { headers: auth.getAuthHeaders(), timeout: config.peertube.timeout }
    );

    res.json({
      success: true,
      data: response.data
    });
  } catch (error) {
    handleError(res, error, 'Failed to fetch profile');
  }
});

// ============================================================================
// COMMENTS
// ============================================================================

/**
 * Get video comments
 */
app.get('/api/videos/:uuid/comments', async (req, res) => {
  try {
    if (!config.features.enableComments) {
      return res.status(403).json({
        success: false,
        error: 'Comments are disabled'
      });
    }

    const { page = 1, count = 10 } = req.query;

    const response = await axios.get(
      `${config.peertube.instanceUrl}/api/v1/videos/${req.params.uuid}/comment-threads`,
      {
        params: {
          start: (page - 1) * count,
          count
        },
        timeout: config.peertube.timeout
      }
    );

    res.json({
      success: true,
      data: response.data.data,
      total: response.data.total
    });
  } catch (error) {
    handleError(res, error, 'Failed to fetch comments');
  }
});

/**
 * Post a comment
 */
app.post('/api/videos/:uuid/comments', requireAuth, async (req, res) => {
  try {
    if (!config.features.enableComments) {
      return res.status(403).json({
        success: false,
        error: 'Comments are disabled'
      });
    }

    const { text } = req.body;

    if (!text || text.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Comment text is required'
      });
    }

    const response = await axios.post(
      `${config.peertube.instanceUrl}/api/v1/videos/${req.params.uuid}/comment-threads`,
      { text: text.trim() },
      { headers: auth.getAuthHeaders(), timeout: config.peertube.timeout }
    );

    res.json({
      success: true,
      data: response.data
    });
  } catch (error) {
    handleError(res, error, 'Failed to post comment');
  }
});

// ============================================================================
// ANALYTICS
// ============================================================================

/**
 * Get video analytics
 */
app.get('/api/analytics/videos/:uuid', requireAuth, async (req, res) => {
  try {
    const stats = analytics.getVideoStats(req.params.uuid);
    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    handleError(res, error, 'Failed to fetch analytics');
  }
});

/**
 * Get platform analytics
 */
app.get('/api/analytics/platform', requireAuth, async (req, res) => {
  try {
    const stats = analytics.getPlatformStats();
    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    handleError(res, error, 'Failed to fetch platform analytics');
  }
});

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

function enrichVideoData(video) {
  return {
    ...video,
    kliq365: {
      embedUrl: `${config.api.baseUrl}/embed/${video.uuid}`,
      shareUrl: `${config.app.website}/videos/${video.uuid}`,
      thumbnailUrl: video.thumbnailPath ? 
        `${config.peertube.instanceUrl}${video.thumbnailPath}` : null,
      isKliq365Content: true,
      branding: config.branding
    }
  };
}

function generateRequestId() {
  return `kliq365-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

function handleError(res, error, message, statusCode = 500) {
  console.error(`Error: ${message}`, error.message);
  
  res.status(error.response?.status || statusCode).json({
    success: false,
    error: message,
    message: error.response?.data?.error || error.message,
    requestId: res.req?.kliq365?.requestId
  });
}

// ============================================================================
// ERROR HANDLING
// ============================================================================

app.use((error, req, res, next) => {
  console.error('Unhandled error:', error);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    message: config.app.name + ' encountered an error',
    requestId: req.kliq365?.requestId
  });
});

app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found',
    message: 'The requested resource does not exist',
    availableEndpoints: [
      'GET /health',
      'GET /api/config',
      'GET /api/videos',
      'GET /api/videos/:uuid',
      'GET /api/videos/search',
      'GET /api/videos/trending'
    ]
  });
});

// ============================================================================
// SERVER STARTUP
// ============================================================================

const PORT = config.api.port;
const HOST = config.api.host;

app.listen(PORT, HOST, async () => {
  console.log('\n' + '='.repeat(60));
  console.log(`🎬 ${config.app.name}`);
  console.log(`📍 Server: http://${HOST}:${PORT}`);
  console.log(`🔗 PeerTube: ${config.peertube.instanceUrl}`);
  console.log(`📊 Analytics: ${config.features.enableAnalytics ? 'Enabled' : 'Disabled'}`);
  console.log(`💾 Cache: ${config.cache.enabled ? 'Enabled' : 'Disabled'}`);
  console.log(`${config.app.copyright}`);
  console.log('='.repeat(60) + '\n');

  // Initialize authentication
  try {
    await auth.authenticate();
    console.log('✅ PeerTube authentication successful');
  } catch (error) {
    console.error('⚠️  PeerTube authentication failed:', error.message);
    console.log('⚠️  Server running in limited mode');
  }
});

module.exports = app;
