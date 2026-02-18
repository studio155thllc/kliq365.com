# Step-by-Step API Setup Guide

Follow these exact steps to set up your API keys.

## 🚀 Quick Start (5 Minutes)

### Step 1: Get OpenAI API Key (Easiest)

1. **Open**: https://platform.openai.com/api-keys
2. **Click**: "Create new secret key"
3. **Name it**: "SEO Tool" (optional)
4. **Copy**: The key (starts with `sk-`)
5. **Paste**: In SEO Tool → Settings → OpenAI API Key
6. **Save**: Click "Save Settings"

**Done!** You can now use content editing and brief generation.

---

## 📋 Detailed Steps

### Getting OpenAI API Key

**Time**: 2-3 minutes

1. Visit https://platform.openai.com
2. Sign up (if new) or log in
3. Click your profile → "View API keys"
4. Click "Create new secret key"
5. Give it a name (optional): "SEO Automation"
6. Click "Create secret key"
7. **COPY THE KEY IMMEDIATELY** (you won't see it again!)
8. Paste it somewhere safe (Notes app, password manager)
9. Go to SEO Tool → Settings
10. Paste in "OpenAI API Key" field
11. Click "Save Settings"
12. ✅ Test: Go to "Copy Editor" and try editing some text

**Cost**: ~$0.002 per 1K tokens (very cheap for testing)

---

### Getting Anthropic API Key (Alternative)

**Time**: 2-3 minutes

1. Visit https://console.anthropic.com/
2. Sign up or log in
3. Go to "API Keys" section
4. Click "Create Key"
5. Name it: "SEO Tool"
6. Copy the key (starts with `sk-ant-`)
7. Go to SEO Tool → Settings
8. Paste in "Anthropic API Key" field
9. Click "Save Settings"
10. ✅ Test: Try content editing

**Note**: Tool prefers Claude if both OpenAI and Anthropic are set.

---

### Getting Semrush API Key

**Time**: 10-15 minutes (requires subscription)

1. **Subscribe to Semrush**:
   - Visit https://www.semrush.com/prices/
   - Choose a plan (Pro, Guru, or Business)
   - Complete signup and payment

2. **Get API Key**:
   - Visit https://www.semrush.com/api/
   - Log in with your Semrush account
   - Click "Generate API Key" or find existing key
   - Copy the API key

3. **Add to Tool**:
   - Go to SEO Tool → Settings
   - Paste in "Semrush API Key" field
   - Click "Save Settings"
   - ✅ Test: Go to "Keyword Analysis" and analyze some keywords

**Cost**: Included with Semrush subscription ($119-449/month)

**Without Semrush**: Tool will use fallback data (less accurate)

---

### Setting Up Google Search Console

**Time**: 15-20 minutes (more technical)

#### Part 1: Google Cloud Setup

1. **Create Project**:
   - Go to https://console.cloud.google.com/
   - Click "Select a project" → "New Project"
   - Name: "SEO Automation"
   - Click "Create"

2. **Enable API**:
   - Go to "APIs & Services" → "Library"
   - Search: "Google Search Console API"
   - Click it → "Enable"

3. **Create Credentials**:
   - Go to "APIs & Services" → "Credentials"
   - Click "Create Credentials" → "OAuth client ID"
   - If prompted, configure consent screen first:
     - User Type: External
     - App name: "SEO Automation Tool"
     - User support email: Your email
     - Developer contact: Your email
     - Click "Save and Continue" through steps
   - Application type: "Web application"
   - Name: "SEO Automation"
   - Authorized redirect URIs: 
     - Add: `http://localhost:3001/oauth/callback`
   - Click "Create"
   - Copy the "Client ID" (not the secret)

#### Part 2: Add to Tool

1. **Set Environment Variable**:
   - Create `.env` file in project root
   - Add: `REACT_APP_GOOGLE_CLIENT_ID=your-client-id-here`
   - Restart the dev server

2. **Connect in Tool**:
   - Go to SEO Tool → Settings
   - Toggle "Google Search Console" ON
   - Enter your GSC email
   - Enter site URL (e.g., `https://yoursite.com`)
   - Click "Connect Google Search Console"
   - Authorize in popup
   - Click "Save Settings"
   - ✅ Test: Go to "Content Decay" and refresh

**Cost**: Free

---

### Setting Up Google Analytics

**Time**: 10-15 minutes

1. **Enable API** (in same Google Cloud project):
   - Go to "APIs & Services" → "Library"
   - Search: "Google Analytics Data API"
   - Click "Enable"

2. **Get Property ID**:
   - Go to https://analytics.google.com/
   - Select your property
   - Go to Admin → Property Settings
   - Copy "Property ID" (format: 123456789)

3. **Connect in Tool**:
   - Go to SEO Tool → Settings
   - Toggle "Google Analytics" ON
   - Enter Property ID
   - Click "Connect Google Analytics"
   - Authorize in popup
   - Click "Save Settings"
   - ✅ Test: Generate a client report

**Cost**: Free

---

## 🎯 Priority Order

Set up in this order for best experience:

1. **First**: OpenAI API Key (enables core features)
2. **Second**: Semrush API Key (enables keyword features)
3. **Third**: Google Search Console (enables content decay)
4. **Fourth**: Google Analytics (enables full reporting)

---

## ⚡ Quick Reference

| Service | URL | Key Format | Required? |
|---------|-----|------------|-----------|
| OpenAI | platform.openai.com/api-keys | `sk-...` | ✅ Yes (or Anthropic) |
| Anthropic | console.anthropic.com | `sk-ant-...` | ✅ Yes (or OpenAI) |
| Semrush | semrush.com/api | Varies | 🟡 Recommended |
| Google GSC | console.cloud.google.com | OAuth setup | 🟢 Optional |
| Google GA | console.cloud.google.com | OAuth setup | 🟢 Optional |

---

## 🆘 Troubleshooting

### "API key not configured" error
- ✅ Check Settings → API Keys are saved
- ✅ Refresh the page
- ✅ Check key is correct (no extra spaces)

### "Rate limit exceeded"
- ✅ Wait a few minutes
- ✅ Check your API usage/billing
- ✅ Upgrade your plan if needed

### Google OAuth not working
- ✅ Check redirect URI matches exactly
- ✅ Check environment variable is set
- ✅ Restart dev server after adding .env

### Features not working
- ✅ Check browser console for errors
- ✅ Verify API keys are correct
- ✅ Test with a simple request first

---

## ✅ Final Checklist

Before you start using the tool:

- [ ] At least one LLM API key added (OpenAI or Anthropic)
- [ ] Settings saved successfully
- [ ] Tested content editing
- [ ] Tested content brief generation
- [ ] (Optional) Semrush key added and tested
- [ ] (Optional) Google APIs set up and tested

**You're ready to go!** 🎉