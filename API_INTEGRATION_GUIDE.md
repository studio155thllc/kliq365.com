# API Integration Guide

This guide explains how to set up and use the real API integrations in the SEO Automation Tool.

## Overview

The SEO Automation Tool integrates with multiple APIs:

1. **OpenAI API** - For ChatGPT-powered content editing and generation
2. **Anthropic API** - For Claude-powered content editing and generation
3. **Semrush API** - For keyword research and SERP analysis
4. **Google Search Console API** - For search performance data
5. **Google Analytics API** - For traffic and engagement metrics

## Setup Instructions

### 1. API Keys Configuration

Navigate to **Settings** in the application and add your API keys:

#### OpenAI API Key
1. Go to [OpenAI Platform](https://platform.openai.com/api-keys)
2. Create a new API key
3. Copy the key (starts with `sk-`)
4. Paste it in Settings → OpenAI API Key

#### Anthropic API Key (Claude)
1. Go to [Anthropic Console](https://console.anthropic.com/)
2. Create a new API key
3. Copy the key (starts with `sk-ant-`)
4. Paste it in Settings → Anthropic API Key

**Note:** The tool will use Claude if available, otherwise fall back to OpenAI.

#### Semrush API Key
1. Go to [Semrush API Dashboard](https://www.semrush.com/api/)
2. Subscribe to an API plan
3. Copy your API key
4. Paste it in Settings → Semrush API Key

### 2. Google APIs Setup

#### Google Search Console

**Option A: OAuth Flow (Recommended)**
1. Create a Google Cloud Project
2. Enable Google Search Console API
3. Create OAuth 2.0 credentials
4. Add redirect URI: `http://localhost:3001/oauth/callback`
5. Set environment variable: `REACT_APP_GOOGLE_CLIENT_ID`
6. Click "Connect Google Search Console" in Settings
7. Authorize the application

**Option B: Service Account (For Server-Side)**
1. Create a service account in Google Cloud Console
2. Download JSON credentials
3. Add service account email to your GSC property
4. Upload credentials file (requires backend implementation)

#### Google Analytics

Similar to Search Console:
1. Enable Google Analytics Data API
2. Set up OAuth or Service Account
3. Connect in Settings

## API Usage Examples

### Content Editing

```javascript
import { apiService } from './services';

// Edit content with AI
const result = await apiService.editContent(
  'Your content here...',
  {
    model: 'gpt-4',
    temperature: 0.7,
    saveToHistory: true,
  }
);

console.log(result.editedContent);
console.log(result.suggestions);
```

### Keyword Analysis

```javascript
// Analyze keywords with Semrush
const keywords = ['SEO automation', 'keyword research'];
const results = await apiService.analyzeKeywords(keywords, {
  database: 'us', // or 'uk', 'ca', etc.
});

console.log(results.keywords);
```

### SERP Scraping

```javascript
// Scrape SERP results
const serpData = await apiService.scrapeSERP(
  'SEO automation tools',
  'United States',
  { limit: 10 }
);

console.log(serpData.organicResults);
```

### Content Decay Detection

```javascript
// Detect content decay (requires GSC setup)
const decayData = await apiService.detectContentDecay({
  siteUrl: 'https://yoursite.com',
  daysBack: 90,
});

console.log(decayData.decayingPages);
```

## Database Storage

All API results are automatically saved to IndexedDB for:
- **Offline access**
- **History tracking**
- **Performance optimization**
- **Data export/backup**

### Accessing Stored Data

```javascript
import { databaseService } from './services';

// Get all workflows
const workflows = await databaseService.getWorkflows();

// Get content briefs
const briefs = await databaseService.getContentBriefs();

// Get keyword analyses
const analyses = await databaseService.getKeywordAnalyses();

// Export all data
const exportData = await databaseService.exportData();
```

## Error Handling

All API services include error handling:

```javascript
try {
  const result = await apiService.editContent(content);
} catch (error) {
  if (error.message.includes('API key')) {
    // Prompt user to add API key
  } else if (error.message.includes('rate limit')) {
    // Handle rate limiting
  } else {
    // General error handling
    console.error('API Error:', error);
  }
}
```

## Fallback Behavior

The tool includes intelligent fallbacks:

1. **LLM Services**: Tries Claude first, falls back to OpenAI
2. **Semrush**: Falls back to mock data if API unavailable
3. **Google APIs**: Uses cached data if API unavailable
4. **Database**: Always available for local storage

## Rate Limiting

Be aware of API rate limits:

- **OpenAI**: Varies by plan (check your dashboard)
- **Anthropic**: Varies by plan
- **Semrush**: Based on your subscription tier
- **Google APIs**: 10,000 requests/day (free tier)

The tool doesn't currently implement rate limiting, so be mindful of usage.

## Cost Optimization

1. **Cache Results**: Results are cached in IndexedDB
2. **Batch Requests**: Keyword analysis batches multiple keywords
3. **Selective Updates**: Only refresh data when needed
4. **Use Mock Data**: For testing, use mock data mode

## Environment Variables

For production, set these environment variables:

```env
REACT_APP_GOOGLE_CLIENT_ID=your-client-id
REACT_APP_API_BASE_URL=https://your-api.com (if using backend proxy)
```

## Backend Integration (Optional)

For production use, consider:

1. **Backend Proxy**: Route API calls through your backend
2. **API Key Security**: Never expose API keys in frontend code
3. **Rate Limiting**: Implement server-side rate limiting
4. **Caching**: Cache API responses on server
5. **Webhooks**: Set up webhooks for async operations

## Troubleshooting

### API Key Not Working
- Verify the key is correct (no extra spaces)
- Check API key permissions
- Verify billing/credits are active

### CORS Errors
- Use backend proxy for external APIs
- Or use browser extensions (development only)

### Rate Limit Errors
- Implement request queuing
- Add delays between requests
- Upgrade API plan

### Database Errors
- Clear browser storage if IndexedDB corrupted
- Check browser compatibility
- Verify storage quota

## Support

For API-specific issues:
- OpenAI: https://help.openai.com/
- Anthropic: https://docs.anthropic.com/
- Semrush: https://www.semrush.com/api/
- Google: https://developers.google.com/

---

**Note**: Always keep your API keys secure. Never commit them to version control.