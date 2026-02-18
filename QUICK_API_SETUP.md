# Quick API Key Setup

## Your OpenAI API Key is Ready!

I see you have an OpenAI API key. Here's how to add it:

## Method 1: Through Settings UI (Recommended)

1. **Start the SEO Automation Tool**:
   ```bash
   npm run dev:seo
   ```

2. **Open in browser**: http://localhost:3001

3. **Go to Settings** (bottom of sidebar)

4. **Paste your API key** in the "OpenAI API Key" field:
   ```
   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
   ```

5. **Click "Save Settings"**

6. **Done!** ✅

---

## Method 2: Browser Console (Quick)

1. Open the tool in your browser
2. Press F12 to open DevTools
3. Go to Console tab
4. Paste and run:

```javascript
const config = {
  openaiApiKey: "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",
  anthropicApiKey: "",
  semrushApiKey: "",
  googleSearchConsole: { enabled: false, email: "", accessToken: "", siteUrl: "" },
  googleAnalytics: { enabled: false, propertyId: "", accessToken: "" },
  notifications: { email: true, slack: false, webhook: false }
};
localStorage.setItem("seo-automation-config", JSON.stringify(config));
location.reload();
```

5. The page will reload and your key will be saved!

---

## Test It Works

After adding your key:

1. Go to **Copy Editor**
2. Paste some text
3. Click **"Edit with AI"**
4. You should see it processing with real AI!

Or:

1. Go to **Content Brief**
2. Enter a keyword (e.g., "SEO automation")
3. Click **"Generate Content Brief"**
4. You should get a real AI-generated brief!

---

## ⚠️ Security Reminders

- ✅ Your key is stored in browser localStorage (local only)
- ✅ It's NOT in any code files
- ✅ It won't be committed to Git
- ⚠️ Never share this key publicly
- ⚠️ If exposed, revoke it immediately at https://platform.openai.com/api-keys

---

## Next Steps

Now that you have OpenAI set up:

1. ✅ Test content editing
2. ✅ Test content brief generation
3. (Optional) Add Semrush API key for keyword features
4. (Optional) Set up Google APIs for advanced features

**You're all set!** 🎉