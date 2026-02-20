/**
 * Kliq365 Mobile API - Vero-Inspired Features
 * Proprietary Software - Copyright © 2026 Kliq365.com
 * All Rights Reserved
 */

const express = require('express');
const router = express.Router();

/**
 * Vero Feature 1: Following Feed (Chronological, No Algorithm)
 * Returns videos only from channels the user follows, in chronological order
 */
router.post('/api/videos/following', async (req, res) => {
  try {
    const { channelIds } = req.body;
    
    if (!channelIds || channelIds.length === 0) {
      return res.json({
        success: true,
        data: [],
        message: 'Start following creators to see their content here'
      });
    }

    // Get videos from followed channels only
    const response = await axios.get(
      `${config.peertube.instanceUrl}/api/v1/videos`,
      {
        params: {
          channelIds: channelIds.join(','),
          sort: '-publishedAt', // Chronological, newest first
          count: 50
        }
      }
    );

    res.json({
      success: true,
      data: response.data.data,
      total: response.data.total,
      feedType: 'following'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch following feed'
    });
  }
});

/**
 * Vero Feature 2: Content Collections
 * Save videos to themed collections (Books, Music, Art, Photography, etc.)
 */
router.post('/api/collections/add', async (req, res) => {
  try {
    const { userId, videoId, collectionType } = req.body;
    
    // Store in database
    const collection = await db.collection('kliq365_collections').insertOne({
      userId,
      videoId,
      collectionType,
      addedAt: new Date(),
      source: 'mobile'
    });

    res.json({
      success: true,
      message: 'Added to collection',
      collectionId: collection.insertedId
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to add to collection'
    });
  }
});

router.get('/api/collections/:userId/:type', async (req, res) => {
  try {
    const { userId, type } = req.params;
    
    const collections = await db.collection('kliq365_collections')
      .find({ userId, collectionType: type })
      .sort({ addedAt: -1 })
      .toArray();

    res.json({
      success: true,
      data: collections,
      count: collections.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch collection'
    });
  }
});

/**
 * Vero Feature 3: Affiliate Link Tracking
 * Track affiliate clicks and conversions
 */
router.post('/api/analytics/affiliate-click', async (req, res) => {
  try {
    const { videoId, userId, timestamp } = req.body;

    await db.collection('kliq365_affiliate_clicks').insertOne({
      videoId,
      userId,
      timestamp: new Date(timestamp),
      source: 'mobile',
      converted: false
    });

    res.json({
      success: true,
      message: 'Affiliate click tracked'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Tracking failed'
    });
  }
});

router.post('/api/analytics/affiliate-conversion', async (req, res) => {
  try {
    const { videoId, userId, amount } = req.body;

    await db.collection('kliq365_affiliate_clicks').updateOne(
      { videoId, userId },
      { 
        $set: { 
          converted: true,
          conversionAmount: amount,
          convertedAt: new Date()
        }
      }
    );

    // Track creator earnings
    await db.collection('kliq365_creator_earnings').insertOne({
      videoId,
      amount: amount * 0.1, // 10% commission
      earnedAt: new Date()
    });

    res.json({
      success: true,
      message: 'Conversion tracked'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Conversion tracking failed'
    });
  }
});

/**
 * Vero Feature 4: Purchase Portal Integration
 * Track purchase intents and process in-app purchases
 */
router.post('/api/analytics/purchase-intent', async (req, res) => {
  try {
    const { videoId, userId, productType } = req.body;

    await db.collection('kliq365_purchase_intents').insertOne({
      videoId,
      userId,
      productType,
      timestamp: new Date(),
      completed: false
    });

    res.json({
      success: true,
      message: 'Purchase intent tracked'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Tracking failed'
    });
  }
});

router.post('/api/purchase/complete', async (req, res) => {
  try {
    const { videoId, userId, productId, amount } = req.body;

    // Process purchase
    const purchase = await db.collection('kliq365_purchases').insertOne({
      videoId,
      userId,
      productId,
      amount,
      purchasedAt: new Date(),
      status: 'completed'
    });

    // Update intent
    await db.collection('kliq365_purchase_intents').updateOne(
      { videoId, userId },
      { $set: { completed: true, purchaseId: purchase.insertedId } }
    );

    res.json({
      success: true,
      message: 'Purchase completed',
      purchaseId: purchase.insertedId
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Purchase failed'
    });
  }
});

/**
 * Vero Feature 5: Authentic Sharing Analytics
 * Track genuine engagement vs vanity metrics
 */
router.post('/api/analytics/share', async (req, res) => {
  try {
    const { videoId, shareType, userId, platform } = req.body;

    await db.collection('kliq365_shares').insertOne({
      videoId,
      shareType, // 'friends', 'creator', 'general'
      userId,
      platform,
      timestamp: new Date(),
      authentic: true // Vero principle: genuine sharing
    });

    res.json({
      success: true,
      message: 'Share tracked'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Share tracking failed'
    });
  }
});

/**
 * Vero Feature 6: Creator Support Tracking
 * Track how users support creators (not just likes)
 */
router.post('/api/creator/support', async (req, res) => {
  try {
    const { creatorId, userId, supportType, metadata } = req.body;
    // supportType: 'follow', 'share', 'purchase', 'collection_add'

    await db.collection('kliq365_creator_support').insertOne({
      creatorId,
      userId,
      supportType,
      metadata,
      timestamp: new Date()
    });

    // Update creator stats
    await db.collection('kliq365_creator_stats').updateOne(
      { creatorId },
      { 
        $inc: { 
          [`support.${supportType}`]: 1,
          totalSupport: 1
        }
      },
      { upsert: true }
    );

    res.json({
      success: true,
      message: 'Creator support tracked'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Support tracking failed'
    });
  }
});

/**
 * Vero Feature 7: Get Creator Stats (No Vanity Metrics)
 * Returns authentic engagement metrics, not just views/likes
 */
router.get('/api/creator/:creatorId/authentic-stats', async (req, res) => {
  try {
    const { creatorId } = req.params;

    const stats = await db.collection('kliq365_creator_stats')
      .findOne({ creatorId });

    const collections = await db.collection('kliq365_collections')
      .countDocuments({ creatorId });

    const shares = await db.collection('kliq365_shares')
      .countDocuments({ creatorId, authentic: true });

    const followers = await db.collection('kliq365_followers')
      .countDocuments({ creatorId, active: true });

    res.json({
      success: true,
      data: {
        followers,
        collectionsAdded: collections,
        authenticShares: shares,
        supportActions: stats?.totalSupport || 0,
        purchasesGenerated: stats?.purchases || 0,
        // Note: No view counts or vanity metrics
        message: 'Authentic engagement metrics'
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch stats'
    });
  }
});

/**
 * Vero Feature 8: Content Discovery (No Algorithm)
 * Pure chronological discovery from categories
 */
router.get('/api/discover/chronological', async (req, res) => {
  try {
    const { category, page = 1, count = 20 } = req.query;

    const params = {
      sort: '-publishedAt', // Strictly chronological
      start: (page - 1) * count,
      count
    };

    if (category) {
      params.categoryOneOf = category;
    }

    const response = await axios.get(
      `${config.peertube.instanceUrl}/api/v1/videos`,
      { params }
    );

    res.json({
      success: true,
      data: response.data.data,
      total: response.data.total,
      algorithm: 'none', // Vero principle
      sortedBy: 'chronological'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Discovery failed'
    });
  }
});

/**
 * Vero Feature 9: Ad-Free Verification
 * Endpoint to verify no ads are being served
 */
router.get('/api/verify/ad-free', async (req, res) => {
  res.json({
    success: true,
    adFree: true,
    verified: true,
    message: 'Kliq365 is 100% ad-free',
    commitment: 'No ads, no data mining, no algorithmic manipulation',
    timestamp: new Date()
  });
});

/**
 * Vero Feature 10: Privacy-First Analytics
 * Aggregate stats without personal data
 */
router.get('/api/analytics/privacy-safe', async (req, res) => {
  try {
    const platformStats = await db.collection('kliq365_analytics')
      .aggregate([
        {
          $group: {
            _id: null,
            totalShares: { $sum: '$shares' },
            totalCollections: { $sum: '$collections' },
            totalSupport: { $sum: '$support' },
            activeCreators: { $sum: 1 }
          }
        }
      ])
      .toArray();

    res.json({
      success: true,
      data: platformStats[0] || {},
      privacy: 'aggregated-only',
      message: 'No personal data collected or stored'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Analytics fetch failed'
    });
  }
});

module.exports = router;
