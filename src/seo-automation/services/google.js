// Google APIs Integration
// Google Search Console and Google Analytics

class GoogleService {
  constructor() {
    this.configManager = null;
    this.accessToken = null;
  }

  setConfigManager(configManager) {
    this.configManager = configManager;
  }

  async getAccessToken() {
    if (!this.configManager) {
      throw new Error('Config manager not initialized');
    }
    const config = this.configManager.getConfig();
    return config.googleSearchConsole?.accessToken || config.googleAnalytics?.accessToken;
  }

  async makeRequest(url, options = {}) {
    const token = await this.getAccessToken();
    
    if (!token) {
      throw new Error('Google API access token not configured');
    }

    const response = await fetch(url, {
      ...options,
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: { message: 'Unknown error' } }));
      throw new Error(error.error?.message || `Google API error: ${response.status}`);
    }

    return response.json();
  }

  // Google Search Console - Get search analytics
  async getSearchAnalytics(siteUrl, startDate, endDate, dimensions = ['query']) {
    try {
      // Note: This requires proper OAuth setup and site verification
      // This is a simplified version
      const response = await this.makeRequest(
        `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`,
        {
          method: 'POST',
          body: JSON.stringify({
            startDate,
            endDate,
            dimensions,
            rowLimit: 1000,
          }),
        }
      );

      return response.rows || [];
    } catch (error) {
      console.error('Google Search Console API error:', error);
      throw error;
    }
  }

  // Get pages with declining performance
  async getContentDecayData(siteUrl, daysBack = 90) {
    try {
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - daysBack);

      const formatDate = (date) => {
        return date.toISOString().split('T')[0];
      };

      // Get current period data
      const currentData = await this.getSearchAnalytics(
        siteUrl,
        formatDate(new Date(startDate.getTime() + daysBack / 2 * 24 * 60 * 60 * 1000)),
        formatDate(endDate),
        ['page']
      );

      // Get previous period data
      const previousData = await this.getSearchAnalytics(
        siteUrl,
        formatDate(startDate),
        formatDate(new Date(startDate.getTime() + daysBack / 2 * 24 * 60 * 60 * 1000)),
        ['page']
      );

      // Compare and find declining pages
      const currentMap = new Map(currentData.map(row => [row.keys[0], row]));
      const previousMap = new Map(previousData.map(row => [row.keys[0], row]));

      const decayingPages = [];

      currentMap.forEach((current, page) => {
        const previous = previousMap.get(page);
        if (previous) {
          const clicksChange = ((current.clicks - previous.clicks) / previous.clicks) * 100;
          const impressionsChange = ((current.impressions - previous.impressions) / previous.impressions) * 100;

          if (clicksChange < -20 || impressionsChange < -20) {
            decayingPages.push({
              url: page,
              currentClicks: current.clicks,
              previousClicks: previous.clicks,
              clicksChange: Math.round(clicksChange),
              currentImpressions: current.impressions,
              previousImpressions: previous.impressions,
              impressionsChange: Math.round(impressionsChange),
              avgPosition: current.position,
              previousPosition: previous.position,
              positionChange: Math.round(previous.position - current.position),
            });
          }
        }
      });

      return decayingPages.sort((a, b) => a.clicksChange - b.clicksChange);
    } catch (error) {
      console.error('Content decay detection error:', error);
      throw error;
    }
  }

  // Google Analytics - Get traffic data
  async getAnalyticsData(propertyId, startDate, endDate, metrics = ['sessions', 'users', 'pageviews']) {
    try {
      const config = this.configManager.getConfig();
      if (!config.googleAnalytics?.enabled) {
        throw new Error('Google Analytics not enabled');
      }

      // Note: This requires GA4 Data API setup
      // This is a simplified version
      const response = await this.makeRequest(
        `https://analyticsdata.googleapis.com/v1beta/properties/${propertyId}:runReport`,
        {
          method: 'POST',
          body: JSON.stringify({
            dateRanges: [
              {
                startDate,
                endDate,
              },
            ],
            metrics: metrics.map(metric => ({ name: metric })),
          }),
        }
      );

      return response.rows || [];
    } catch (error) {
      console.error('Google Analytics API error:', error);
      throw error;
    }
  }

  // OAuth flow initiation (simplified - requires proper OAuth setup)
  initiateOAuth(service = 'search-console') {
    const clientId = process.env.REACT_APP_GOOGLE_CLIENT_ID;
    const redirectUri = `${window.location.origin}/oauth/callback`;
    const scope = service === 'search-console' 
      ? 'https://www.googleapis.com/auth/webmasters.readonly'
      : 'https://www.googleapis.com/auth/analytics.readonly';

    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=${encodeURIComponent(scope)}&access_type=offline&prompt=consent`;

    window.location.href = authUrl;
  }
}

export const googleService = new GoogleService();
export default googleService;