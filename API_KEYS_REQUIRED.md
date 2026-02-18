# API Keys Required for SEO Automation Tool

## Required vs Optional API Keys

### 🔴 Required (At Least One LLM)
You need **at least one** of these for content editing and brief generation:

#### Option 1: OpenAI API Key (Recommended)
- **What it's for**: Content editing, content brief generation, H2 ideas
- **Where to get it**: https://platform.openai.com/api-keys
- **Cost**: Pay-as-you-go (check current pricing)
- **How to get**:
  1. Go to https://platform.openai.com
  2. Sign up or log in
  3. Navigate to API Keys section
  4. Click "Create new secret key"
  5. Copy the key (starts with `sk-`)
  6. **Important**: Save it immediately - you won't see it again!

#### Option 2: Anthropic API Key (Claude)
- **What it's for**: Alternative to OpenAI for content editing and briefs
- **Where to get it**: https://console.anthropic.com/
- **Cost**: Pay-as-you-go
- **How to get**:
  1. Go to https://console.anthropic.com/
  2. Sign up or log in
  3. Navigate to API Keys
  4. Create a new API key
  5. Copy the key (starts with `sk-ant-`)

**Note**: The tool will use Claude if available, otherwise fall back to OpenAI. If neither is configured, content editing and brief generation won't work.

---

### 🟡 Optional (But Recommended)

#### Semrush API Key
- **What it's for**: 
  - Keyword analysis (search volume, CPC, difficulty)
  - SERP scraping
  - Keyword suggestions
- **Where to get it**: https://www.semrush.com/api/
- **Cost**: Requires Semrush subscription (various plans available)
- **How to get**:
  1. Subscribe to a Semrush plan that includes API access
  2. Go to https://www.semrush.com/api/
  3. Generate your API key
  4. Copy the key

**Without Semrush**: Keyword analysis and SERP scraping will use fallback/mock data

---

### 🟢 Optional (For Advanced Features)

#### Google Search Console API
- **What it's for**: 
  - Content decay detection
  - Search performance data
  - Traffic and ranking analysis
- **Where to get it**: 
  1. Requires Google Cloud Project setup
  2. Enable Google Search Console API
  3. Set up OAuth 2.0 credentials
- **Cost**: Free (but requires technical setup)
- **How to set up**:
  1. Create a Google Cloud Project: https://console.cloud.google.com/
  2. Enable "Google Search Console API"
  3. Create OAuth 2.0 credentials
  4. Add redirect URI: `http://localhost:3001/oauth/callback`
  5. Set environment variable: `REACT_APP_GOOGLE_CLIENT_ID`

**Without GSC**: Content decay detection will use cached data or won't work

#### Google Analytics API
- **What it's for**: 
  - Traffic data in client reports
  - Engagement metrics
- **Where to get it**: Similar to GSC setup
- **Cost**: Free (requires technical setup)
- **How to set up**:
  1. Enable "Google Analytics Data API" in Google Cloud Console
  2. Set up OAuth or Service Account
  3. Connect in Settings

**Without GA**: Client reports won't include traffic data from Analytics

---

## Quick Setup Guide

### Minimum Setup (Basic Functionality)
1. ✅ **OpenAI API Key** OR **Anthropic API Key**
   - Enables: Content editing, Content brief generation

### Recommended Setup (Full Functionality)
1. ✅ **OpenAI API Key** OR **Anthropic API Key**
2. ✅ **Semrush API Key**
   - Enables: Real keyword data, SERP scraping

### Full Setup (All Features)
1. ✅ **OpenAI API Key** OR **Anthropic API Key**
2. ✅ **Semrush API Key**
3. ✅ **Google Search Console** (OAuth setup)
4. ✅ **Google Analytics** (OAuth setup)

---

## Where to Add API Keys

1. Open the SEO Automation Tool
2. Navigate to **Settings** (bottom of sidebar)
3. Enter your API keys in the respective fields
4. Click **Save Settings**

---

## Cost Estimates

### OpenAI
- GPT-4: ~$0.03 per 1K input tokens, ~$0.06 per 1K output tokens
- GPT-3.5: Much cheaper (~$0.0015 per 1K tokens)
- **Estimated monthly cost**: $10-50 for moderate use

### Anthropic (Claude)
- Claude Opus: ~$0.015 per 1K input tokens, ~$0.075 per 1K output tokens
- **Estimated monthly cost**: $20-100 for moderate use

### Semrush
- Requires subscription: $119-$449/month
- API access included in most plans

### Google APIs
- **Free** - No cost for API usage

---

## Security Best Practices

1. ⚠️ **Never commit API keys to Git**
2. ✅ Store keys securely in Settings (localStorage)
3. ✅ Use environment variables for production
4. ✅ Rotate keys periodically
5. ✅ Monitor API usage to prevent unexpected charges

---

## Testing Without API Keys

The tool includes fallback/mock data for:
- Keyword analysis (if Semrush unavailable)
- SERP scraping (if Semrush unavailable)
- Content decay (if GSC unavailable)

However, **content editing and brief generation require at least one LLM API key**.

---

## Need Help?

- **OpenAI Support**: https://help.openai.com/
- **Anthropic Support**: https://docs.anthropic.com/
- **Semrush Support**: https://www.semrush.com/api/
- **Google APIs**: https://developers.google.com/

---

## Summary

**Minimum Required**: 
- OpenAI API Key **OR** Anthropic API Key

**Recommended**:
- OpenAI/Anthropic + Semrush API Key

**Full Features**:
- All of the above + Google Search Console + Google Analytics

Start with just an OpenAI API key to get started, then add others as needed!