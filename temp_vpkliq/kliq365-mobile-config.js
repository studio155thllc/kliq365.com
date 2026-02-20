/**
 * Kliq365 Mobile App Configuration - Vero-Inspired Features
 * Proprietary Software - Copyright © 2026 Kliq365.com
 * All Rights Reserved
 */

module.exports = {
  app: {
    name: 'Kliq365 Mobile',
    version: '1.0.0',
    platform: 'iOS & Android',
    minimumVersion: {
      ios: '13.0',
      android: '8.0'
    }
  },

  // Vero-Inspired Core Principles
  principles: {
    adFree: true,              // Never show ads
    noAlgorithm: true,         // Chronological feeds only
    noDataMining: true,        // No user data collection for ads
    creatorFirst: true,        // Prioritize creator revenue
    authenticEngagement: true, // No vanity metrics
    privacyFocused: true       // Minimal data collection
  },

  // Feed Configuration (Vero-Style)
  feed: {
    defaultType: 'chronological',  // Never algorithmic
    types: {
      chronological: {
        enabled: true,
        sort: '-publishedAt',
        label: 'Recent'
      },
      following: {
        enabled: true,
        sort: '-publishedAt',
        label: 'Following'
      },
      // Note: No "trending" or "recommended" feeds
    },
    pageSize: 20,
    refreshInterval: 300000,  // 5 minutes
    offlineCache: true
  },

  // Content Collections (Vero Feature)
  collections: {
    enabled: true,
    types: [
      {
        id: 'videos',
        name: 'Videos',
        icon: '🎬',
        color: '#f1680d'
      },
      {
        id: 'music',
        name: 'Music',
        icon: '🎵',
        color: '#ff6b9d'
      },
      {
        id: 'art',
        name: 'Art',
        icon: '🎨',
        color: '#7c4dff'
      },
      {
        id: 'photography',
        name: 'Photography',
        icon: '📸',
        color: '#00bcd4'
      },
      {
        id: 'books',
        name: 'Books',
        icon: '📚',
        color: '#4caf50'
      },
      {
        id: 'tutorials',
        name: 'Tutorials',
        icon: '📖',
        color: '#ff9800'
      }
    ],
    syncInterval: 600000,  // 10 minutes
    maxItemsPerCollection: 1000
  },

  // Affiliate & Commerce (Vero Feature)
  commerce: {
    enabled: true,
    affiliateProgram: {
      enabled: true,
      commission: {
        creator: 0.10,   // 10% to creator
        platform: 0.02   // 2% to platform
      },
      trackingEnabled: true
    },
    purchasePortal: {
      enabled: true,
      supportedPayments: ['stripe', 'paypal', 'apple_pay', 'google_pay'],
      currencies: ['USD', 'EUR', 'GBP']
    },
    productTypes: [
      'physical_goods',
      'digital_downloads',
      'subscriptions',
      'services',
      'event_tickets'
    ]
  },

  // Engagement System (No Vanity Metrics)
  engagement: {
    // Note: No public view counts or like counts
    hideVanityMetrics: true,
    authenticActions: [
      {
        id: 'connect',
        label: 'Connect',
        icon: '💖',
        description: 'Show genuine appreciation'
      },
      {
        id: 'share',
        label: 'Share',
        icon: '📤',
        description: 'Share with your network'
      },
      {
        id: 'save',
        label: 'Save',
        icon: '📚',
        description: 'Add to collection'
      },
      {
        id: 'support',
        label: 'Support',
        icon: '🌟',
        description: 'Support the creator'
      }
    ],
    privateMetrics: {
      // Only shown to content creator
      creatorOnly: [
        'authentic_shares',
        'collection_adds',
        'support_actions',
        'purchases_generated',
        'follower_growth'
      ]
    }
  },

  // Creator Support Features
  creatorSupport: {
    followSystem: {
      enabled: true,
      notifyOnNewContent: true,
      chronologicalFeed: true
    },
    supportOptions: [
      {
        id: 'follow',
        label: 'Follow Creator',
        icon: '➕'
      },
      {
        id: 'share_work',
        label: 'Share Their Work',
        icon: '📢'
      },
      {
        id: 'add_collection',
        label: 'Add to Collection',
        icon: '💾'
      },
      {
        id: 'view_all',
        label: 'View All Content',
        icon: '🎬'
      },
      {
        id: 'purchase',
        label: 'Buy Products',
        icon: '🛍️'
      }
    ],
    directMessaging: false,  // Keep it simple
    tipping: true,           // Optional tip feature
    subscriptions: true      // Creator subscriptions
  },

  // Sharing Configuration
  sharing: {
    enabled: true,
    platforms: [
      'sms',
      'email',
      'twitter',
      'facebook',
      'instagram',
      'whatsapp',
      'telegram'
    ],
    includeAffiliateLink: true,
    trackAuthenticity: true,
    shareTemplates: {
      default: 'Check out "${videoTitle}" by ${creatorName} on Kliq365!',
      withAffiliate: 'Check out "${videoTitle}" on Kliq365! ${affiliateLink}',
      support: 'Support ${creatorName} by checking out "${videoTitle}" on Kliq365!'
    }
  },

  // Privacy & Security
  privacy: {
    dataCollection: {
      minimal: true,
      purpose: 'functionality-only',
      noThirdParty: true,
      noAdvertisingData: true
    },
    analytics: {
      aggregate: true,      // Only aggregate stats
      anonymous: true,      // No personal identification
      optOut: true         // Users can opt out completely
    },
    security: {
      encryption: 'end-to-end',
      biometricAuth: true,
      secureStorage: true
    }
  },

  // User Interface
  ui: {
    theme: {
      primary: '#f1680d',
      secondary: '#d15a0a',
      accent: '#ff8c42',
      background: '#ffffff',
      text: '#1a1a1a',
      textSecondary: '#606060'
    },
    features: {
      darkMode: true,
      animations: true,
      haptics: true,
      accessibility: true
    },
    layout: {
      cardStyle: 'elevated',    // Vero-style cards
      spacing: 'comfortable',
      typography: 'clean'
    }
  },

  // Content Discovery (No Algorithm)
  discovery: {
    algorithmic: false,         // Never use algorithms
    methods: [
      {
        id: 'chronological',
        label: 'Recent',
        sort: '-publishedAt'
      },
      {
        id: 'following',
        label: 'Following',
        filter: 'followed_channels'
      },
      {
        id: 'categories',
        label: 'Categories',
        browse: 'by_category'
      }
    ],
    search: {
      enabled: true,
      filters: ['category', 'creator', 'date_range'],
      sort: 'relevance'  // Only in search
    }
  },

  // Offline Support
  offline: {
    enabled: true,
    caching: {
      videos: true,
      thumbnails: true,
      metadata: true,
      maxStorage: 1024,  // MB
      autoCleanup: true
    },
    sync: {
      onWifi: true,
      backgroundSync: true
    }
  },

  // Notifications
  notifications: {
    enabled: true,
    types: [
      {
        id: 'new_content',
        label: 'New Content from Creators',
        default: true
      },
      {
        id: 'creator_live',
        label: 'Creator Going Live',
        default: true
      },
      {
        id: 'collection_updates',
        label: 'Collection Updates',
        default: false
      },
      {
        id: 'purchase_updates',
        label: 'Purchase & Order Updates',
        default: true
      }
    ],
    frequency: 'real-time',
    quiet_hours: true
  },

  // Performance
  performance: {
    videoCaching: true,
    imageOptimization: true,
    lazyLoading: true,
    prefetching: true,
    compressionLevel: 'high'
  },

  // Target Audience (Vero-Style)
  targetAudience: {
    primaryCreators: [
      'Cosplayers',
      'Tattoo Artists',
      'Photographers',
      'Musicians',
      'Filmmakers',
      'Makeup Artists',
      'Digital Artists',
      'Content Creators'
    ],
    ageGroup: '18-45',
    interests: [
      'art',
      'photography',
      'music',
      'fashion',
      'culture',
      'creativity'
    ]
  },

  // Monetization (Creator-First)
  monetization: {
    creatorRevenue: {
      affiliateCommission: 0.10,   // 10%
      purchaseCommission: 0.05,    // 5%
      subscriptionRevenue: 0.85,   // 85%
      tipRevenue: 0.95            // 95% (5% processing)
    },
    platformFee: {
      affiliate: 0.02,    // 2%
      purchase: 0.05,     // 5%
      subscription: 0.15, // 15%
      processing: 0.05    // 5%
    },
    payoutSchedule: 'weekly',
    minimumPayout: 25
  },

  // Features Enabled
  features: {
    adFreeGuarantee: true,
    chronologicalFeed: true,
    creatorCollections: true,
    affiliateLinks: true,
    purchasePortal: true,
    directSupport: true,
    privateMetrics: true,
    offlineMode: true,
    darkMode: true,
    biometricAuth: true,
    
    // Explicitly disabled (Vero principles)
    algorithmicFeed: false,
    advertisingNetwork: false,
    dataMining: false,
    thirdPartyTracking: false,
    autoplay: false
  },

  // API Configuration
  api: {
    baseUrl: process.env.KLIQ365_API_URL || 'https://api.kliq365.com',
    timeout: 15000,
    retries: 3,
    caching: true,
    compression: true
  }
};
