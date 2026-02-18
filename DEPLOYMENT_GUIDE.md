# KLIQ365.com Deployment Guide

**Host:** Vercel  
**Domain:** GoDaddy (kliq365.com)

Complete guide to deploy KLIQ365 to kliq365.com using Vercel and GoDaddy.

## 🌐 Step 1: Register Domain (kliq365.com) at GoDaddy

1. Go to https://www.godaddy.com/
2. Search for "kliq365.com"
3. Add to cart and complete purchase (~$12-15/year)
4. Complete domain registration

## 🚀 Step 2: Deploy to Vercel

**Why Vercel:**
- ✅ Free tier available
- ✅ Automatic HTTPS
- ✅ Global CDN
- ✅ Easy GoDaddy domain connection
- ✅ Automatic deployments from GitHub

**Setup Steps:**

1. **Create Vercel Account**
   - Go to https://vercel.com/
   - Sign up with GitHub/GitLab/Bitbucket

2. **Deploy Project**
   ```bash
   # Install Vercel CLI
   npm i -g vercel
   
   # Login
   vercel login
   
   # Deploy
   cd C:\Users\amiar\Kliq365-Enhanced
   vercel
   
   # Follow prompts:
   # - Set up and deploy? Yes
   # - Which scope? Your account
   # - Link to existing project? No
   # - Project name? kliq365
   # - Directory? ./
   # - Override settings? No
   ```

3. **Connect Domain**
   - Go to Vercel Dashboard → Your Project → Settings → Domains
   - Add domain: `kliq365.com`
   - Add domain: `www.kliq365.com`
   - Copy DNS records shown

4. **Update DNS at GoDaddy**
   - Go to GoDaddy → My Products → Domains → kliq365.com → DNS
   - Add the DNS records from Vercel:
     ```
     Type: A
     Name: @
     Value: 76.76.21.21
     
     Type: CNAME
     Name: www
     Value: cname.vercel-dns.com
     ```
   - Wait 24-48 hours for DNS propagation

## 📦 Step 3: Build Project for Production

Before deploying, build the project:

```bash
cd C:\Users\amiar\Kliq365-Enhanced

# Install dependencies (if not done)
npm install

# Build for production
npm run build

# The dist/ folder contains production-ready files
```

## 🔧 Step 4: DNS Configuration (GoDaddy)

| Type  | Name | Value                 |
|-------|------|------------------------|
| A     | @    | 76.76.21.21            |
| CNAME | www  | cname.vercel-dns.com   |

In GoDaddy: My Products → Domains → kliq365.com → DNS → Add record for each.

## ✅ Step 5: Verify Deployment

1. Wait 24-48 hours for DNS propagation
2. Visit https://kliq365.com
3. Visit https://www.kliq365.com
4. Check SSL certificate (automatic with Vercel)

## 🔒 Step 6: HTTPS

Vercel automatically provides SSL certificates. No extra setup needed.

## 🚀 Quick Deploy Commands

```bash
npm i -g vercel
cd C:\Users\amiar\Kliq365-Enhanced
npm run build
vercel --prod
```

Or run the script:
```powershell
.\deploy.ps1
```

## 💰 Cost

- **Domain (GoDaddy):** ~$12-15/year
- **Hosting (Vercel):** FREE (free tier)
- **SSL:** FREE (included)
- **Total:** ~$12-15/year

## 🎯 Recommended Setup

1. **Domain:** GoDaddy (kliq365.com)
2. **Hosting:** Vercel
3. **DNS:** Managed in GoDaddy, pointing to Vercel

## 📤 File uploads

The app can upload files (profile/cover photos, post images, etc.) via **POST /api/upload**, which stores them in **Vercel Blob**.

1. **Create a Blob store (one-time)**  
   Vercel Dashboard → your project → **Storage** → **Connect Database** → **Create New** → **Blob** → Create (e.g. name "uploads").  
   Vercel adds `BLOB_READ_WRITE_TOKEN` to the project env.

2. **Use in the app**  
   - From the client, call `uploadFile(file)` from `src/utils/upload.js` (POSTs to `/api/upload`, returns the public URL).  
   - Max ~4 MB per file (Vercel request body limit). For larger files you’d use Vercel Blob client uploads.

3. **Local dev**  
   For local testing, add `BLOB_READ_WRITE_TOKEN` to `.env.local` (get it from Vercel → Project → Settings → Environment Variables). The upload API runs when you use `vercel dev` or deploy.

## 📰 Base44 Post feed (optional)

The feed can load posts from your Base44 app when configured:

1. **Add env vars in Vercel**  
   Project → Settings → Environment Variables:
   - `BASE44_API_KEY` – your Base44 API key (never commit this)
   - `BASE44_APP_ID` – your app ID (default: `695eab699f5990ca79e47683`)

2. **Behaviour**  
   `syncWithServer()` fetches from **GET /api/base44/posts**, maps Base44 Post entities to the feed format, and merges them into the timeline. If not configured, the feed uses local/sample posts only.

3. **Updating posts**  
   Use `updatePostEntity(entityId, updateData)` from `src/api/base44Posts.js` to update posts in Base44. Filterable fields: content, images, video_url, author_name, author_email, author_photo_url, reactions, shares_count, etc.

4. **Admin Data Export (exportUsers)**  
   Admins can export all users from Base44 at `/admin/export`. When `BASE44_API_KEY` and `BASE44_APP_ID` are set, the export fetches User entities from Base44 via **GET /api/base44/users**. Otherwise, it uses local IndexedDB/seed data. You can also call `base44.functions.invoke('exportUsers')` for programmatic access.

## 📺 Live video streaming & chat (optional)

Uses **Agora RTC** for real-time video and a built-in chat panel alongside streams.

1. **Add env vars in Vercel**  
   Project → Settings → Environment Variables:
   - `AGORA_APP_ID` – your Agora App ID (from console.agora.io)
   - `AGORA_APP_CERTIFICATE` – your App Certificate (for token generation)

2. **Where it appears**  
   - Live tab → **Go Live** or click any stream card → `/live/room/:channel`
   - Host: camera + mic, can broadcast
   - Viewer: watch stream + use live chat
   - Chat is local to the room (no backend yet)

3. **Token API**  
   - **GET /api/agora/token** – returns RTC token for joining a channel (query: `channel`, `uid`, `role`)

## 🤖 AI bio suggestions (optional)

Edit Profile includes an "AI suggest bio" button. When `OPENAI_API_KEY` is set in Vercel env, it uses GPT-4o-mini to generate a short bio. Otherwise, it returns a template-based suggestion.

## 📝 Next Steps After Deployment

1. ✅ Test all pages
2. ✅ Set up Google Analytics (optional)
3. ✅ Configure SEO meta tags (already in index.html)
4. ✅ Submit sitemap to Google Search Console: https://kliq365.com/sitemap.xml

## 🆘 Troubleshooting

### DNS not working?
- Wait 24-48 hours
- Check A and CNAME in GoDaddy match the table above
- Use https://dnschecker.org/ to verify

### SSL certificate issues?
- Vercel auto-configures SSL. Wait 24 hours after DNS propagation.
- Check Vercel → Project → Settings → Domains for verification status.

### Build errors?
- Check Node.js version (18+)
- Run `npm install` again
- Check for missing dependencies

## 📞 Support

- Vercel Support: https://vercel.com/support
- GoDaddy Help: https://www.godaddy.com/help

---

**Your site will be live at: https://kliq365.com** 🎉
