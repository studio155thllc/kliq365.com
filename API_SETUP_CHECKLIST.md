# API Setup Checklist

Use this checklist to track your progress setting up API keys for the SEO Automation Tool.

## 🔴 Required: At Least One LLM API Key

### Option 1: OpenAI API Key
- [ ] Go to https://platform.openai.com
- [ ] Sign up or log in to your account
- [ ] Navigate to API Keys section (https://platform.openai.com/api-keys)
- [ ] Click "Create new secret key"
- [ ] Name your key (e.g., "SEO Automation Tool")
- [ ] Copy the key (starts with `sk-`)
- [ ] **IMPORTANT**: Save it somewhere safe - you won't see it again!
- [ ] Open SEO Automation Tool
- [ ] Go to Settings
- [ ] Paste key in "OpenAI API Key" field
- [ ] Click "Save Settings"
- [ ] ✅ Test by generating a content brief

### Option 2: Anthropic API Key (Claude)
- [ ] Go to https://console.anthropic.com/
- [ ] Sign up or log in
- [ ] Navigate to API Keys section
- [ ] Click "Create Key"
- [ ] Name your key (e.g., "SEO Automation")
- [ ] Copy the key (starts with `sk-ant-`)
- [ ] **IMPORTANT**: Save it somewhere safe
- [ ] Open SEO Automation Tool
- [ ] Go to Settings
- [ ] Paste key in "Anthropic API Key" field
- [ ] Click "Save Settings"
- [ ] ✅ Test by editing some content

**Note**: You only need ONE of the above. The tool prefers Claude if both are available.

---

## 🟡 Recommended: Semrush API Key

- [ ] Subscribe to a Semrush plan (https://www.semrush.com/prices/)
  - [ ] Choose a plan that includes API access
  - [ ] Complete payment/signup
- [ ] Go to https://www.semrush.com/api/
- [ ] Log in with your Semrush account
- [ ] Generate your API key
- [ ] Copy the API key
- [ ] Open SEO Automation Tool
- [ ] Go to Settings
- [ ] Paste key in "Semrush API Key" field
- [ ] Click "Save Settings"
- [ ] ✅ Test by analyzing keywords

**Without Semrush**: Keyword analysis and SERP scraping will use fallback data.

---

## 🟢 Optional: Google Search Console

- [ ] Create a Google Cloud Project
  - [ ] Go to https://console.cloud.google.com/
  - [ ] Click "Create Project"
  - [ ] Name your project (e.g., "SEO Automation")
  - [ ] Click "Create"
- [ ] Enable Google Search Console API
  - [ ] In your project, go to "APIs & Services" > "Library"
  - [ ] Search for "Google Search Console API"
  - [ ] Click "Enable"
- [ ] Create OAuth 2.0 Credentials
  - [ ] Go to "APIs & Services" > "Credentials"
  - [ ] Click "Create Credentials" > "OAuth client ID"
  - [ ] Choose "Web application"
  - [ ] Add authorized redirect URI: `http://localhost:3001/oauth/callback`
  - [ ] Click "Create"
  - [ ] Copy the Client ID
- [ ] Set Environment Variable
  - [ ] Create `.env` file in project root (if not exists)
  - [ ] Add: `REACT_APP_GOOGLE_CLIENT_ID=your-client-id-here`
- [ ] Open SEO Automation Tool
- [ ] Go to Settings
- [ ] Toggle "Google Search Console" ON
- [ ] Enter your GSC account email
- [ ] Enter your site URL (e.g., https://yoursite.com)
- [ ] Click "Connect Google Search Console"
- [ ] Authorize the application
- [ ] Click "Save Settings"
- [ ] ✅ Test by checking content decay detection

**Without GSC**: Content decay detection won't work (will use cached data if available).

---

## 🟢 Optional: Google Analytics

- [ ] Create a Google Cloud Project (if not done for GSC)
- [ ] Enable Google Analytics Data API
  - [ ] In Google Cloud Console, go to "APIs & Services" > "Library"
  - [ ] Search for "Google Analytics Data API"
  - [ ] Click "Enable"
- [ ] Create OAuth 2.0 Credentials (if not done for GSC)
  - [ ] Use same credentials or create new ones
- [ ] Open SEO Automation Tool
- [ ] Go to Settings
- [ ] Toggle "Google Analytics" ON
- [ ] Enter your GA4 Property ID (found in GA4 admin)
- [ ] Click "Connect Google Analytics"
- [ ] Authorize the application
- [ ] Click "Save Settings"
- [ ] ✅ Test by generating a client report

**Without GA**: Client reports won't include Analytics traffic data.

---

## 📋 Quick Setup Summary

### Minimum Setup (Basic Features)
- [x] Get OpenAI OR Anthropic API key
- [x] Add key to Settings
- [x] Save Settings
- [x] Test content editing

### Recommended Setup (Most Features)
- [x] Get OpenAI/Anthropic API key
- [x] Get Semrush API key
- [x] Add both keys to Settings
- [x] Save Settings
- [x] Test all features

### Full Setup (All Features)
- [x] Get OpenAI/Anthropic API key
- [x] Get Semrush API key
- [x] Set up Google Search Console
- [x] Set up Google Analytics
- [x] Add all keys/integrations to Settings
- [x] Save Settings
- [x] Test all features

---

## 🧪 Testing Checklist

After adding API keys, test each feature:

### Content Features
- [ ] Copy Editor: Paste content and click "Edit with AI"
- [ ] Content Brief: Generate a brief for a keyword
- [ ] Verify results appear correctly

### Keyword Features
- [ ] Keyword Analysis: Enter keywords and analyze
- [ ] SERP Scraper: Scrape results for a keyword
- [ ] Verify data is accurate (not mock data)

### Analysis Features
- [ ] Interlinking: Find opportunities for a URL
- [ ] Content Decay: Check for decaying pages (requires GSC)
- [ ] Client Reporting: Generate a report (requires GSC/GA)

### Workflow Features
- [ ] Create a new workflow
- [ ] Add nodes to workflow
- [ ] Save workflow
- [ ] Test workflow execution

---

## 💰 Cost Tracking

Track your API usage costs:

### OpenAI
- [ ] Set up usage alerts at https://platform.openai.com/usage
- [ ] Set budget limit: $____
- [ ] Current monthly spend: $____

### Anthropic
- [ ] Monitor usage at https://console.anthropic.com/
- [ ] Set budget limit: $____
- [ ] Current monthly spend: $____

### Semrush
- [ ] Plan: ___________
- [ ] Monthly cost: $____
- [ ] API calls remaining: ____

### Google APIs
- [ ] Free tier (no cost)
- [ ] Monitor usage in Google Cloud Console

---

## 🔒 Security Checklist

- [ ] Never commit API keys to Git
- [ ] Keys are stored in localStorage (browser only)
- [ ] Don't share your API keys
- [ ] Rotate keys periodically
- [ ] Monitor for unexpected usage
- [ ] Set up billing alerts

---

## 📝 Notes

Use this space to track your setup:

**OpenAI Key**: _________________________________
**Anthropic Key**: _________________________________
**Semrush Key**: _________________________________
**Google Client ID**: _________________________________
**GSC Site URL**: _________________________________
**GA Property ID**: _________________________________

**Setup Date**: ___________
**Last Updated**: ___________

---

## ✅ Completion Status

- [ ] Minimum setup complete
- [ ] Recommended setup complete
- [ ] Full setup complete
- [ ] All features tested
- [ ] Ready to use!

---

**Last Updated**: Check off items as you complete them to track your progress!