/**
 * Kliq365 PeerTube Integration Configuration
 * Proprietary Software - Copyright © 2026 Kliq365.com
 * All Rights Reserved
 */

module.exports = {
  // Application Info
  app: {
    name: 'Kliq365 Video Platform',
    version: '1.0.0',
    copyright: '© 2026 Kliq365.com. All Rights Reserved.',
    supportEmail: 'support@kliq365.com',
    website: 'https://kliq365.com'
  },

  // PeerTube Instance Configuration
  peertube: {
    instanceUrl: process.env.KLIQ365_PEERTUBE_URL || 'https://videos.kliq365.com',
    apiVersion: 'v1',
    timeout: 15000,
    retryAttempts: 3,
    retryDelay: 1000
  },

  // Authentication
  auth: {
    tokenRefreshThreshold: 300000, // 5 minutes before expiry
    sessionTimeout: 3600000, // 1 hour
    maxLoginAttempts: 5,
    lockoutDuration: 900000 // 15 minutes
  },

  // API Configuration
  api: {
    port: process.env.KLIQ365_API_PORT || 3000,
    host: process.env.KLIQ365_API_HOST || 'localhost',
    baseUrl: process.env.KLIQ365_API_BASE_URL || 'https://api.kliq365.com',
    corsOrigins: [
      'https://kliq365.com',
      'https://www.kliq365.com',
      'https://app.kliq365.com',
      'http://localhost:3000',
      'http://localhost:3001'
    ],
    rateLimit: {
      windowMs: 15 * 60 * 1000, // 15 minutes
      maxRequests: 100
    }
  },

  // Video Settings
  video: {
    defaultPageSize: 12,
    maxPageSize: 50,
    defaultSort: '-publishedAt',
    enabledCategories: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    thumbnailSizes: {
      small: '320x180',
      medium: '640x360',
      large: '1280x720'
    },
    maxUploadSize: 2147483648, // 2GB
    allowedFormats: ['mp4', 'webm', 'ogv', 'avi', 'mov'],
    defaultPrivacy: 1, // Public
    embedOptions: {
      autoplay: false,
      controls: true,
      muted: false,
      loop: false,
      title: true,
      warningTitle: true,
      peertubeLink: false
    }
  },

  // Cache Configuration
  cache: {
    enabled: true,
    ttl: {
      videos: 300, // 5 minutes
      video: 300,
      categories: 3600, // 1 hour
      channels: 600, // 10 minutes
      playlists: 600,
      comments: 180 // 3 minutes
    },
    maxSize: 100 // MB
  },

  // Logging
  logging: {
    level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
    format: 'json',
    destination: './logs/kliq365-peertube.log',
    maxFiles: 10,
    maxSize: '10m'
  },

  // Feature Flags
  features: {
    enableComments: true,
    enableLikes: true,
    enableSharing: true,
    enablePlaylists: true,
    enableDownload: false, // Disable downloads for proprietary content
    enableReporting: true,
    enableAnalytics: true,
    enableRecommendations: true,
    enableLiveStreaming: true,
    enableSubscriptions: true
  },

  // Branding
  branding: {
    primaryColor: '#f1680d',
    secondaryColor: '#d15a0a',
    accentColor: '#ff8c42',
    logoUrl: '/assets/kliq365-logo.png',
    faviconUrl: '/assets/kliq365-favicon.ico',
    customCSS: '/assets/kliq365-custom.css'
  },

  // Analytics
  analytics: {
    enabled: true,
    provider: 'kliq365-analytics',
    trackVideoViews: true,
    trackUserEngagement: true,
    trackPerformance: true,
    sendInterval: 60000 // 1 minute
  },

  // Security
  security: {
    enableCSRF: true,
    enableHelmet: true,
    enableSanitization: true,
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        scriptSrc: ["'self'"],
        imgSrc: ["'self'", "data:", "https:"],
        mediaSrc: ["'self'", "https:"],
        frameSrc: ["'self'", process.env.KLIQ365_PEERTUBE_URL]
      }
    }
  },

  // Email Notifications
  email: {
    enabled: true,
    provider: 'kliq365-mailer',
    from: 'noreply@kliq365.com',
    templates: {
      welcome: './templates/email/welcome.html',
      videoPublished: './templates/email/video-published.html',
      commentReceived: './templates/email/comment-received.html'
    }
  },

  // Database (for caching and user preferences)
  database: {
    type: process.env.KLIQ365_DB_TYPE || 'mongodb',
    host: process.env.KLIQ365_DB_HOST || 'localhost',
    port: process.env.KLIQ365_DB_PORT || 27017,
    name: process.env.KLIQ365_DB_NAME || 'kliq365_peertube',
    user: process.env.KLIQ365_DB_USER,
    password: process.env.KLIQ365_DB_PASSWORD
  },

  // CDN Configuration
  cdn: {
    enabled: false,
    provider: 'cloudflare',
    baseUrl: 'https://cdn.kliq365.com',
    cacheControl: 'public, max-age=31536000'
  }
};
