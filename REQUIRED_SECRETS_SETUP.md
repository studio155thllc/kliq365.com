# KLIQ365-Enhanced – Required Secrets to Function

**Important:** This app is **standalone** and does **NOT** need any legacy vendor secrets. It runs without them.

---

## Minimum Required (for full functionality)

### 1. Profile photo upload (Vercel deploy)

| Secret | Where to get it | Required for |
|--------|------------------|--------------|
| **BLOB_READ_WRITE_TOKEN** | Vercel Dashboard → Your Project → **Storage** → **Create Database** → **Blob** | Profile picture uploads |

**Steps:**
1. Go to [vercel.com](https://vercel.com) → your KLIQ365 project  
2. Click **Storage** tab  
3. **Create Database** → choose **Blob**  
4. Connect it to your project  
5. Vercel auto-adds `BLOB_READ_WRITE_TOKEN` to Environment Variables  

**Without this:** App runs, but profile photo upload fails with "Upload not configured".

---

## Optional (depending on your setup)

| Secret | When needed |
|--------|-------------|
| **VITE_API_URL** | Only if using a separate backend (e.g. `backend/server.js` on Railway/Heroku). For Vercel-only: not needed (upload uses `/api/upload` on same origin). |
| **JWT_SECRET** | Only if running `backend/server.js` for auth. |
| **CRON_SECRET** | Only if using external cron to hit `/api/ok`. |
| **KERNEL_API_KEY** | Only if you use Kernel AI features. |

---

## What works WITHOUT any secrets

- Feed, posts, stories, reels, live, marketplace, gaming pages  
- Navigation, routing, dark mode  
- Seed data / demo content  
- Local storage (likes, saved posts, settings)  

---

## Quick setup checklist (Vercel)

1. [ ] Deploy to Vercel (`vercel` or push to GitHub)  
2. [ ] Storage → Create Blob store → Connect to project  
3. [ ] Redeploy (or trigger new deployment)  
4. [ ] Profile photo upload now works  

---

## If you have legacy vendor secrets

If you exported secrets from the previous platform, you do **not** need them for Kliq365-Enhanced. The app was migrated away from that provider. User avatars in seed data may still point to external CDN URLs (they load fine), but new uploads go to Vercel Blob.
