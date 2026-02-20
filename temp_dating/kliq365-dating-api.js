/**
 * Kliq365 Dating API - RealConnect Backend
 * Proprietary Software - Copyright © 2026 Kliq365.com
 * All Rights Reserved
 */

const express = require('express');
const router = express.Router();
const multer = require('multer');
const sharp = require('sharp');
const path = require('path');

// Configure multer for photo uploads
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png/;
    const mimetype = allowedTypes.test(file.mimetype);
    if (mimetype) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type'));
    }
  }
});

/**
 * BeReal Feature 1: Post Real Moment (Dual Camera)
 * Upload front and back camera photos within time limit
 */
router.post('/api/dating/real-moment', 
  upload.fields([
    { name: 'frontPhoto', maxCount: 1 },
    { name: 'backPhoto', maxCount: 1 }
  ]), 
  async (req, res) => {
    try {
      const { userId, promptId, caption, timestamp } = req.body;
      
      // Verify time limit (2 minutes)
      const prompt = await db.collection('dating_prompts')
        .findOne({ id: parseInt(promptId) });
      
      if (!prompt || Date.now() > prompt.expiresAt) {
        return res.status(400).json({
          success: false,
          error: 'Prompt expired'
        });
      }

      // Process photos (no filters allowed - BeReal principle)
      const frontPhoto = req.files['frontPhoto'][0];
      const backPhoto = req.files['backPhoto'][0];

      // Resize and optimize (but don't enhance)
      const processedFront = await sharp(frontPhoto.buffer)
        .resize(1080, 1920, { fit: 'cover' })
        .jpeg({ quality: 85 })
        .toBuffer();

      const processedBack = await sharp(backPhoto.buffer)
        .resize(1920, 1080, { fit: 'cover' })
        .jpeg({ quality: 85 })
        .toBuffer();

      // Save to storage
      const frontPath = `/uploads/dating/${userId}/front_${Date.now()}.jpg`;
      const backPath = `/uploads/dating/${userId}/back_${Date.now()}.jpg`;

      await saveToStorage(frontPath, processedFront);
      await saveToStorage(backPath, processedBack);

      // Create real moment document
      const realMoment = await db.collection('dating_real_moments').insertOne({
        userId,
        promptId,
        frontPhoto: frontPath,
        backPhoto: backPath,
        caption: caption || '',
        timestamp: Date.now(),
        authentic: true,
        noFilters: true,
        expiresAt: Date.now() + (24 * 60 * 60 * 1000), // 24 hours
        views: 0,
        likes: 0
      });

      // Update user profile
      await db.collection('dating_profiles').updateOne(
        { userId },
        { 
          $set: { 
            lastRealMoment: realMoment.insertedId,
            lastActiveAt: Date.now()
          }
        }
      );

      res.json({
        success: true,
        momentId: realMoment.insertedId,
        message: 'Real moment posted!'
      });
    } catch (error) {
      console.error('Real moment error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to post real moment'
      });
    }
});

/**
 * BeReal Feature 2: Discover Profiles with Real Moments
 * Only show profiles that have posted today
 */
router.get('/api/dating/discover', async (req, res) => {
  try {
    const { userId, mode, page = 1, limit = 20 } = req.query;

    const user = await db.collection('dating_profiles').findOne({ userId });
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User profile not found'
      });
    }

    // Get user's passes and likes
    const passedUsers = await db.collection('dating_passes')
      .find({ userId })
      .toArray()
      .then(docs => docs.map(d => d.passedUserId));

    const likedUsers = await db.collection('dating_likes')
      .find({ userId })
      .toArray()
      .then(docs => docs.map(d => d.likedUserId));

    const excludedUsers = [...passedUsers, ...likedUsers, userId];

    // Build query based on mode
    let query = {
      userId: { $nin: excludedUsers },
      active: true,
      lastRealMoment: { $exists: true }
    };

    // Filter by preferences
    if (user.preferences?.ageRange) {
      query.age = {
        $gte: user.preferences.ageRange.min,
        $lte: user.preferences.ageRange.max
      };
    }

    if (user.preferences?.gender) {
      query.gender = { $in: user.preferences.gender };
    }

    // Distance filter
    if (mode === 'nearby' && user.location) {
      query.location = {
        $near: {
          $geometry: user.location,
          $maxDistance: user.preferences?.maxDistance || 50000 // 50km
        }
      };
    }

    // Fetch profiles
    const profiles = await db.collection('dating_profiles')
      .find(query)
      .sort({ lastActiveAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray();

    // Enrich with real moments
    const enrichedProfiles = await Promise.all(
      profiles.map(async (profile) => {
        const realMoment = await db.collection('dating_real_moments')
          .findOne({ 
            _id: profile.lastRealMoment,
            expiresAt: { $gt: Date.now() }
          });

        return {
          userId: profile.userId,
          name: profile.name,
          age: profile.age,
          gender: profile.gender,
          occupation: profile.occupation,
          education: profile.education,
          location: profile.city || 'Unknown',
          distance: calculateDistance(user.location, profile.location),
          verified: profile.verified || false,
          realMoment: realMoment ? {
            frontPhoto: realMoment.frontPhoto,
            backPhoto: realMoment.backPhoto,
            caption: realMoment.caption,
            timestamp: realMoment.timestamp
          } : null,
          interests: profile.interests || [],
          photos: profile.photos || []
        };
      })
    );

    res.json({
      success: true,
      profiles: enrichedProfiles,
      total: enrichedProfiles.length,
      page: parseInt(page)
    });
  } catch (error) {
    console.error('Discovery error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch profiles'
    });
  }
});

/**
 * Like Action with Match Detection
 */
router.post('/api/dating/like', async (req, res) => {
  try {
    const { userId, likedUserId, timestamp } = req.body;

    // Check if already liked
    const existing = await db.collection('dating_likes')
      .findOne({ userId, likedUserId });

    if (existing) {
      return res.json({
        success: true,
        match: false,
        message: 'Already liked'
      });
    }

    // Record the like
    await db.collection('dating_likes').insertOne({
      userId,
      likedUserId,
      timestamp,
      type: 'regular'
    });

    // Check for mutual like (match)
    const mutualLike = await db.collection('dating_likes')
      .findOne({ 
        userId: likedUserId, 
        likedUserId: userId 
      });

    if (mutualLike) {
      // Create match
      const match = await db.collection('dating_matches').insertOne({
        users: [userId, likedUserId],
        matchedAt: Date.now(),
        conversation: {
          messages: [],
          lastMessage: null,
          unreadCount: { [userId]: 0, [likedUserId]: 0 }
        }
      });

      // Notify both users
      await sendMatchNotification(userId, likedUserId);

      res.json({
        success: true,
        match: true,
        matchId: match.insertedId,
        message: "It's a match!"
      });
    } else {
      res.json({
        success: true,
        match: false,
        message: 'Like recorded'
      });
    }
  } catch (error) {
    console.error('Like error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to process like'
    });
  }
});

/**
 * SuperLike Action (Premium Feature)
 */
router.post('/api/dating/superlike', async (req, res) => {
  try {
    const { userId, superLikedUserId, timestamp } = req.body;

    // Check superlike limits
    const today = new Date().setHours(0, 0, 0, 0);
    const superlikesToday = await db.collection('dating_likes')
      .countDocuments({
        userId,
        type: 'super',
        timestamp: { $gte: today }
      });

    if (superlikesToday >= 5) {
      return res.status(400).json({
        success: false,
        error: 'Daily superlike limit reached'
      });
    }

    // Record the superlike
    await db.collection('dating_likes').insertOne({
      userId,
      likedUserId: superLikedUserId,
      timestamp,
      type: 'super'
    });

    // Notify the superliked user
    await sendSuperLikeNotification(superLikedUserId, userId);

    // Check for match
    const mutualLike = await db.collection('dating_likes')
      .findOne({ 
        userId: superLikedUserId, 
        likedUserId: userId 
      });

    if (mutualLike) {
      const match = await db.collection('dating_matches').insertOne({
        users: [userId, superLikedUserId],
        matchedAt: Date.now(),
        superLike: true,
        conversation: {
          messages: [],
          lastMessage: null,
          unreadCount: { [userId]: 0, [superLikedUserId]: 0 }
        }
      });

      res.json({
        success: true,
        match: true,
        matchId: match.insertedId,
        superlike: true
      });
    } else {
      res.json({
        success: true,
        match: false,
        superlike: true
      });
    }
  } catch (error) {
    console.error('SuperLike error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to process superlike'
    });
  }
});

/**
 * Pass Action
 */
router.post('/api/dating/pass', async (req, res) => {
  try {
    const { userId, passedUserId } = req.body;

    await db.collection('dating_passes').insertOne({
      userId,
      passedUserId,
      timestamp: Date.now()
    });

    res.json({
      success: true,
      message: 'Pass recorded'
    });
  } catch (error) {
    console.error('Pass error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to process pass'
    });
  }
});

/**
 * Get User Matches
 */
router.get('/api/dating/matches/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    const matches = await db.collection('dating_matches')
      .find({ 
        users: userId,
        active: true
      })
      .sort({ matchedAt: -1 })
      .toArray();

    // Enrich with user data
    const enrichedMatches = await Promise.all(
      matches.map(async (match) => {
        const otherUserId = match.users.find(id => id !== userId);
        const otherUser = await db.collection('dating_profiles')
          .findOne({ userId: otherUserId });

        const lastMoment = await db.collection('dating_real_moments')
          .findOne({ _id: otherUser.lastRealMoment });

        return {
          matchId: match._id,
          user: {
            userId: otherUser.userId,
            name: otherUser.name,
            age: otherUser.age,
            photo: lastMoment?.frontPhoto,
            verified: otherUser.verified
          },
          matchedAt: match.matchedAt,
          lastMessage: match.conversation?.lastMessage,
          unreadCount: match.conversation?.unreadCount?.[userId] || 0
        };
      })
    );

    res.json({
      success: true,
      matches: enrichedMatches,
      count: enrichedMatches.length
    });
  } catch (error) {
    console.error('Matches fetch error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch matches'
    });
  }
});

/**
 * Send Message
 */
router.post('/api/dating/message', async (req, res) => {
  try {
    const { matchId, senderId, message, type = 'text' } = req.body;

    const match = await db.collection('dating_matches')
      .findOne({ _id: matchId });

    if (!match) {
      return res.status(404).json({
        success: false,
        error: 'Match not found'
      });
    }

    const recipientId = match.users.find(id => id !== senderId);

    const messageDoc = {
      senderId,
      recipientId,
      message,
      type,
      timestamp: Date.now(),
      read: false
    };

    // Add message to conversation
    await db.collection('dating_matches').updateOne(
      { _id: matchId },
      {
        $push: { 'conversation.messages': messageDoc },
        $set: { 
          'conversation.lastMessage': messageDoc,
          [`conversation.unreadCount.${recipientId}`]: 
            (match.conversation?.unreadCount?.[recipientId] || 0) + 1
        }
      }
    );

    // Send push notification
    await sendMessageNotification(recipientId, senderId, message);

    res.json({
      success: true,
      message: 'Message sent'
    });
  } catch (error) {
    console.error('Message send error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to send message'
    });
  }
});

/**
 * Get Daily Prompt
 */
router.get('/api/dating/daily-prompt', async (req, res) => {
  try {
    const prompts = [
      { id: 1, text: "Show your authentic self right now", emoji: "✨" },
      { id: 2, text: "Where are you and what are you doing?", emoji: "📍" },
      { id: 3, text: "Share your current vibe", emoji: "🎭" },
      { id: 4, text: "What's making you happy today?", emoji: "😊" },
      { id: 5, text: "Your real life, unfiltered", emoji: "🎯" },
      { id: 6, text: "Capture this moment authentically", emoji: "⏰" },
      { id: 7, text: "Show what you're passionate about", emoji: "❤️" },
      { id: 8, text: "Your genuine smile right now", emoji: "😄" }
    ];

    const randomPrompt = prompts[Math.floor(Math.random() * prompts.length)];
    const expiresAt = Date.now() + (2 * 60 * 1000); // 2 minutes

    // Store prompt
    await db.collection('dating_prompts').insertOne({
      ...randomPrompt,
      expiresAt,
      createdAt: Date.now()
    });

    res.json({
      success: true,
      prompt: { ...randomPrompt, expiresAt }
    });
  } catch (error) {
    console.error('Prompt error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get prompt'
    });
  }
});

/**
 * Update Profile
 */
router.put('/api/dating/profile/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const updates = req.body;

    // Validate updates
    const allowedFields = [
      'name', 'age', 'gender', 'occupation', 'education',
      'bio', 'interests', 'preferences', 'city'
    ];

    const filteredUpdates = {};
    for (const field of allowedFields) {
      if (updates[field] !== undefined) {
        filteredUpdates[field] = updates[field];
      }
    }

    await db.collection('dating_profiles').updateOne(
      { userId },
      { $set: { ...filteredUpdates, updatedAt: Date.now() } }
    );

    res.json({
      success: true,
      message: 'Profile updated'
    });
  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update profile'
    });
  }
});

/**
 * Analytics: Track Profile View
 */
router.post('/api/dating/analytics/view', async (req, res) => {
  try {
    const { viewerId, viewedUserId } = req.body;

    await db.collection('dating_analytics').insertOne({
      type: 'profile_view',
      viewerId,
      viewedUserId,
      timestamp: Date.now()
    });

    // Increment view count
    await db.collection('dating_profiles').updateOne(
      { userId: viewedUserId },
      { $inc: { profileViews: 1 } }
    );

    res.json({ success: true });
  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({ success: false });
  }
});

// Helper Functions
function calculateDistance(loc1, loc2) {
  if (!loc1 || !loc2) return null;
  
  const R = 6371; // Earth's radius in km
  const dLat = (loc2.lat - loc1.lat) * Math.PI / 180;
  const dLon = (loc2.lng - loc1.lng) * Math.PI / 180;
  
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(loc1.lat * Math.PI / 180) * Math.cos(loc2.lat * Math.PI / 180) *
    Math.sin(dLon/2) * Math.sin(dLon/2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return Math.round(R * c);
}

async function saveToStorage(path, buffer) {
  // Implementation depends on storage solution (S3, local, etc.)
  // This is a placeholder
  return path;
}

async function sendMatchNotification(userId1, userId2) {
  // Send push notifications
  console.log(`Match notification sent to ${userId1} and ${userId2}`);
}

async function sendSuperLikeNotification(recipientId, senderId) {
  // Send superlike notification
  console.log(`SuperLike notification sent to ${recipientId} from ${senderId}`);
}

async function sendMessageNotification(recipientId, senderId, message) {
  // Send message notification
  console.log(`Message notification sent to ${recipientId} from ${senderId}`);
}

module.exports = router;
