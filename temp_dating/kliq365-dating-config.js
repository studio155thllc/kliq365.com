/**
 * Kliq365 Dating - RealConnect Configuration
 * Proprietary Software - Copyright © 2026 Kliq365.com
 * All Rights Reserved
 */

module.exports = {
  app: {
    name: 'RealConnect',
    tagline: 'Authentic Dating by Kliq365',
    version: '1.0.0',
    platform: 'iOS & Android',
    website: 'https://kliq365.com/dating'
  },

  // BeReal-Inspired Core Features
  authenticity: {
    dualCameraRequired: true,      // Front + back photos
    noFiltersAllowed: true,         // No beauty filters
    timeLimit: 120,                 // 2 minutes to respond
    noEditing: true,                // No photo editing
    expiryTime: 86400000,          // 24 hours (1 day)
    mutualParticipation: true       // Must post to see others
  },

  // Daily Prompts System
  prompts: {
    enabled: true,
    frequency: 'daily',
    randomTime: true,
    timeWindow: 120,                // 2 minutes
    missedPenalty: false,           // No penalty for missing
    promptTypes: [
      'authentic_moment',
      'current_activity',
      'mood_check',
      'passion_share',
      'genuine_smile',
      'life_snapshot'
    ]
  },

  // Discovery Settings
  discovery: {
    modes: {
      realMoments: {
        enabled: true,
        label: 'Real Moments',
        description: 'Profiles with today\'s authentic posts',
        requiresPost: true
      },
      nearby: {
        enabled: true,
        label: 'Nearby',
        description: 'People near your location',
        requiresLocation: true
      },
      interests: {
        enabled: true,
        label: 'Shared Interests',
        description: 'Based on common interests'
      }
    },
    filters: {
      age: {
        min: 18,
        max: 99,
        default: { min: 22, max: 35 }
      },
      distance: {
        min: 1,
        max: 500,
        default: 50,
        unit: 'km'
      },
      gender: {
        options: ['male', 'female', 'non-binary', 'all'],
        default: 'all'
      }
    },
    dailyLimit: {
      free: 50,
      premium: 'unlimited'
    }
  },

  // Matching System
  matching: {
    algorithm: 'mutual_like',
    instantMatch: true,
    matchExpiry: null,              // Matches don't expire
    superLikes: {
      enabled: true,
      dailyLimit: {
        free: 5,
        premium: 25
      },
      priority: true,
      notification: true
    },
    boosts: {
      enabled: true,
      duration: 1800000,            // 30 minutes
      visibility: 10                // 10x visibility
    }
  },

  // Messaging System
  messaging: {
    requireMatch: true,
    textMessages: true,
    voiceMessages: true,
    photoMessages: true,
    videoMessages: false,           // Coming soon
    gifs: true,
    stickers: true,
    readReceipts: true,
    typingIndicators: true,
    messageExpiry: null,
    encryption: 'end-to-end',
    icebreakers: [
      "What's your go-to weekend activity?",
      "Best travel destination you've been to?",
      "What's your hidden talent?",
      "Coffee or tea person?",
      "What's making you smile today?"
    ]
  },

  // Profile System
  profile: {
    requiredFields: [
      'name',
      'age',
      'gender',
      'city',
      'realMoment'
    ],
    optionalFields: [
      'occupation',
      'education',
      'height',
      'ethnicity',
      'religion',
      'politics',
      'drinking',
      'smoking',
      'children',
      'pets'
    ],
    bio: {
      maxLength: 500,
      required: false
    },
    photos: {
      min: 1,                       // Real moment counts as 1
      max: 9,
      maxSize: 10485760,           // 10MB
      formats: ['jpg', 'jpeg', 'png'],
      requireFaceVerification: true
    },
    interests: {
      min: 3,
      max: 10,
      categories: [
        'Outdoors', 'Fitness', 'Travel', 'Food', 'Music',
        'Art', 'Reading', 'Movies', 'Gaming', 'Sports',
        'Photography', 'Cooking', 'Dancing', 'Fashion'
      ]
    },
    verification: {
      enabled: true,
      methods: ['selfie', 'id', 'phone'],
      badgeVisible: true
    }
  },

  // Safety & Moderation
  safety: {
    reportSystem: true,
    blockSystem: true,
    screenshotDetection: true,
    photoModeration: {
      ai: true,
      manual: true,
      inappropriate: 'auto-remove',
      nudity: 'auto-remove',
      violence: 'auto-remove'
    },
    ageVerification: {
      required: true,
      minimumAge: 18,
      verification: ['id_check', 'face_match']
    },
    background: 'none',             // No background checks
    scamDetection: true,
    catfishPrevention: true
  },

  // Premium Features
  premium: {
    tiers: {
      free: {
        price: 0,
        features: [
          'unlimited_swipes',
          'real_moments',
          'matches',
          'messaging',
          '5_superlikes_daily'
        ]
      },
      plus: {
        price: 9.99,
        interval: 'month',
        features: [
          'all_free_features',
          'see_who_liked_you',
          '25_superlikes_daily',
          'rewind_last_swipe',
          'passport_mode',
          'no_ads'
        ]
      },
      gold: {
        price: 29.99,
        interval: 'month',
        features: [
          'all_plus_features',
          'profile_boost_monthly',
          'priority_likes',
          'see_everyone_who_likes',
          'unlimited_superlikes',
          'read_receipts',
          'premium_badge'
        ]
      }
    }
  },

  // Gamification
  gamification: {
    achievements: true,
    streaks: true,
    levels: true,
    badges: [
      {
        id: 'authentic_100',
        name: 'Authentic 100',
        description: '100 real moments posted',
        icon: '✨'
      },
      {
        id: 'matchmaker',
        name: 'Matchmaker',
        description: '50 matches made',
        icon: '❤️'
      },
      {
        id: 'conversation_starter',
        name: 'Conversation Starter',
        description: '100 messages sent',
        icon: '💬'
      },
      {
        id: 'early_bird',
        name: 'Early Bird',
        description: 'Posted within 1 minute',
        icon: '🐦'
      }
    ],
    rewards: {
      superLikes: true,
      boosts: true,
      premiumDays: true
    }
  },

  // Analytics & Insights
  analytics: {
    profileViews: true,
    likes received: true,
    matchRate: true,
    responseRate: true,
    peakActivityTimes: true,
    popular: true
  },

  // UI/UX Design
  ui: {
    theme: {
      primary: '#f1680d',
      secondary: '#ff8c42',
      accent: '#ffd700',
      background: '#f8f9fa',
      surface: '#ffffff',
      text: '#1a1a1a',
      textSecondary: '#606060',
      success: '#4caf50',
      error: '#ff5252',
      warning: '#ffc107'
    },
    animations: {
      enabled: true,
      duration: 300,
      easing: 'ease-in-out'
    },
    haptics: true,
    darkMode: true,
    accessibility: {
      largeText: true,
      highContrast: true,
      screenReader: true,
      voiceControl: true
    }
  },

  // Notifications
  notifications: {
    push: true,
    email: false,
    sms: false,
    types: {
      newMatch: {
        enabled: true,
        priority: 'high',
        sound: 'match.mp3'
      },
      newMessage: {
        enabled: true,
        priority: 'high',
        sound: 'message.mp3'
      },
      newLike: {
        enabled: true,
        priority: 'normal'
      },
      superLike: {
        enabled: true,
        priority: 'high',
        sound: 'superlike.mp3'
      },
      dailyPrompt: {
        enabled: true,
        priority: 'normal',
        randomTime: true
      }
    },
    quietHours: {
      enabled: true,
      start: '22:00',
      end: '08:00'
    }
  },

  // Social Features
  social: {
    shareMatches: false,           // Privacy-focused
    shareProfile: false,
    friendReferrals: true,
    socialProof: {
      mutualFriends: false,        // Privacy
      mutualInterests: true,
      commonPlaces: false          // Privacy
    }
  },

  // Privacy Settings
  privacy: {
    dataCollection: 'minimal',
    dataRetention: '30_days_after_account_deletion',
    thirdPartySharing: false,
    advertising: false,
    analytics: 'aggregated_only',
    location: {
      precision: 'city',           // Not exact location
      sharing: 'optional',
      hideDistance: false
    },
    profileVisibility: {
      public: false,
      matchesOnly: true,
      hiddenMode: 'premium_feature'
    }
  },

  // Success Metrics
  metrics: {
    avgResponseTime: true,
    matchSuccessRate: true,
    conversationLength: true,
    meetupRate: false,              // Private
    satisfactionScore: true
  },

  // Target Demographics
  demographics: {
    ageRange: [18, 45],
    primaryAgeGroup: [22, 35],
    genderDistribution: 'balanced',
    urbanFocus: true,
    education: 'varied',
    income: 'varied'
  },

  // Content Moderation
  moderation: {
    aiModeration: true,
    humanReview: true,
    reportThreshold: 3,
    autoban: {
        enabled: true,
        triggers: ['nudity', 'spam', 'harassment']
    },
    appeal: true,
    appealTime: 86400000           // 24 hours
  },

  // API Configuration
  api: {
    baseUrl: process.env.KLIQ365_API_URL || 'https://api.kliq365.com',
    version: 'v1',
    timeout: 15000,
    retries: 3,
    rateLimit: {
      windowMs: 900000,            // 15 minutes
      maxRequests: 100
    }
  },

  // Storage
  storage: {
    photos: {
      provider: 's3',
      bucket: 'kliq365-dating-photos',
      cdn: 'https://cdn.kliq365.com/dating',
      maxSize: 10485760,           // 10MB
      formats: ['jpg', 'jpeg', 'png'],
      compression: {
        quality: 85,
        maxWidth: 1920,
        maxHeight: 1920
      }
    },
    videos: {
      enabled: false,              // Coming soon
      maxSize: 104857600,          // 100MB
      maxDuration: 60              // 60 seconds
    }
  }
};
