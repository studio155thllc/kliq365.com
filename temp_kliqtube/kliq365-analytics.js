/**
 * Kliq365 Analytics Module
 * Proprietary Software - Copyright © 2026 Kliq365.com
 * All Rights Reserved
 */

class Kliq365Analytics {
  constructor(config) {
    this.config = config;
    this.events = [];
    this.videoViews = new Map();
    this.videoStats = new Map();
    this.platformStats = {
      totalRequests: 0,
      totalVideoViews: 0,
      totalSearches: 0,
      totalErrors: 0,
      uniqueVideos: new Set(),
      startTime: Date.now()
    };

    if (config.enabled) {
      this.startReportingInterval();
    }

    console.log('[Kliq365 Analytics] Initialized');
  }

  track(eventType, data) {
    if (!this.config.enabled) return;

    const event = {
      id: this.generateEventId(),
      type: eventType,
      timestamp: Date.now(),
      data: data,
      userAgent: data.userAgent || 'unknown'
    };

    this.events.push(event);
    this.platformStats.totalRequests++;

    // Keep only last 10000 events
    if (this.events.length > 10000) {
      this.events.shift();
    }

    // Update specific counters
    if (eventType === 'video_view') {
      this.platformStats.totalVideoViews++;
    } else if (eventType === 'video_search') {
      this.platformStats.totalSearches++;
    }
  }

  trackVideoView(uuid, videoData) {
    if (!this.config.enabled) return;

    this.platformStats.uniqueVideos.add(uuid);

    // Update view count
    const currentViews = this.videoViews.get(uuid) || 0;
    this.videoViews.set(uuid, currentViews + 1);

    // Update video stats
    if (!this.videoStats.has(uuid)) {
      this.videoStats.set(uuid, {
        uuid: uuid,
        title: videoData.name,
        views: 0,
        lastViewed: null,
        firstViewed: Date.now(),
        totalWatchTime: 0,
        averageWatchTime: 0,
        completionRate: 0
      });
    }

    const stats = this.videoStats.get(uuid);
    stats.views++;
    stats.lastViewed = Date.now();
    this.videoStats.set(uuid, stats);

    this.track('video_view', {
      videoUuid: uuid,
      videoTitle: videoData.name,
      views: stats.views
    });
  }

  trackVideoEngagement(uuid, engagementData) {
    if (!this.config.enabled) return;

    const stats = this.videoStats.get(uuid);
    if (!stats) return;

    if (engagementData.watchTime) {
      stats.totalWatchTime += engagementData.watchTime;
      stats.averageWatchTime = stats.totalWatchTime / stats.views;
    }

    if (engagementData.completed) {
      stats.completionRate = ((stats.completionRate * (stats.views - 1)) + 100) / stats.views;
    }

    this.videoStats.set(uuid, stats);
  }

  getVideoStats(uuid) {
    const stats = this.videoStats.get(uuid);
    const views = this.videoViews.get(uuid) || 0;

    if (!stats) {
      return {
        uuid: uuid,
        views: views,
        exists: false
      };
    }

    return {
      ...stats,
      views: views,
      exists: true
    };
  }

  getTopVideos(limit = 10) {
    const sorted = Array.from(this.videoStats.values())
      .sort((a, b) => b.views - a.views)
      .slice(0, limit);

    return sorted;
  }

  getPlatformStats() {
    const uptime = Date.now() - this.platformStats.startTime;
    const uptimeHours = (uptime / (1000 * 60 * 60)).toFixed(2);

    return {
      totalRequests: this.platformStats.totalRequests,
      totalVideoViews: this.platformStats.totalVideoViews,
      totalSearches: this.platformStats.totalSearches,
      totalErrors: this.platformStats.totalErrors,
      uniqueVideos: this.platformStats.uniqueVideos.size,
      uptimeMs: uptime,
      uptimeHours: uptimeHours,
      averageRequestsPerHour: (this.platformStats.totalRequests / parseFloat(uptimeHours)).toFixed(2),
      topVideos: this.getTopVideos(5),
      recentEvents: this.events.slice(-10)
    };
  }

  getEventsByType(eventType, limit = 100) {
    return this.events
      .filter(event => event.type === eventType)
      .slice(-limit);
  }

  getEventsByTimeRange(startTime, endTime) {
    return this.events.filter(event =>
      event.timestamp >= startTime && event.timestamp <= endTime
    );
  }

  getRecentEvents(limit = 50) {
    return this.events.slice(-limit);
  }

  trackError(error, context) {
    this.platformStats.totalErrors++;
    
    this.track('error', {
      message: error.message,
      stack: error.stack,
      context: context
    });
  }

  generateEventId() {
    return `kliq365-event-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  startReportingInterval() {
    if (!this.config.sendInterval) return;

    setInterval(() => {
      this.generateReport();
    }, this.config.sendInterval);

    console.log('[Kliq365 Analytics] Reporting interval started');
  }

  generateReport() {
    const report = {
      timestamp: Date.now(),
      platform: this.getPlatformStats(),
      topVideos: this.getTopVideos(10),
      recentErrors: this.getEventsByType('error', 10),
      performance: {
        totalEvents: this.events.length,
        eventsPerMinute: (this.events.length / ((Date.now() - this.platformStats.startTime) / 60000)).toFixed(2)
      }
    };

    console.log('[Kliq365 Analytics] Report generated:', JSON.stringify(report, null, 2));
    return report;
  }

  clearOldEvents(olderThan = 86400000) { // Default: 24 hours
    const cutoff = Date.now() - olderThan;
    const initialLength = this.events.length;

    this.events = this.events.filter(event => event.timestamp >= cutoff);

    const removed = initialLength - this.events.length;
    if (removed > 0) {
      console.log(`[Kliq365 Analytics] Cleared ${removed} old events`);
    }

    return removed;
  }

  reset() {
    this.events = [];
    this.videoViews.clear();
    this.videoStats.clear();
    this.platformStats = {
      totalRequests: 0,
      totalVideoViews: 0,
      totalSearches: 0,
      totalErrors: 0,
      uniqueVideos: new Set(),
      startTime: Date.now()
    };

    console.log('[Kliq365 Analytics] Analytics reset');
  }

  exportData() {
    return {
      events: this.events,
      videoViews: Array.from(this.videoViews.entries()),
      videoStats: Array.from(this.videoStats.entries()),
      platformStats: {
        ...this.platformStats,
        uniqueVideos: Array.from(this.platformStats.uniqueVideos)
      },
      exportedAt: Date.now()
    };
  }

  importData(data) {
    if (data.events) this.events = data.events;
    if (data.videoViews) this.videoViews = new Map(data.videoViews);
    if (data.videoStats) this.videoStats = new Map(data.videoStats);
    if (data.platformStats) {
      this.platformStats = {
        ...data.platformStats,
        uniqueVideos: new Set(data.platformStats.uniqueVideos)
      };
    }

    console.log('[Kliq365 Analytics] Data imported successfully');
  }
}

module.exports = Kliq365Analytics;
