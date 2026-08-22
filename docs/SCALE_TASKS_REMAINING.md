# Complete remaining scale tasks (interactive)

Use this when the agent cannot create vendor accounts for you.

## 1) Resend email (password reset) — required for real mail

1. Sign up: https://resend.com
2. Add + verify domain `kliq365.com` (or use their onboarding domain for tests)
3. Create an API key
4. Run (paste key when prompted, do not commit it):

```powershell
npx @railway/cli variable set RESEND_API_KEY --stdin -s "kliq365.com"
# then paste the key and press Enter
npx @railway/cli up -s "kliq365.com"
```

5. Test: open https://kliq365.com/forgot-password and request a reset for your email.

## 2) MongoDB Atlas (optional upgrade from Railway Mongo plugin)

Current production already has working `MONGODB_URI` + `REDIS_URL` on Railway (gate green).
Move to Atlas when you need backups / bigger tiers:

1. Create Atlas M10+ in **US West** (near Railway)
2. Network Access → allow Railway IPs or `0.0.0.0/0`
3. Database Access → user + password
4. Connect → Drivers → copy URI
5. `npx @railway/cli variable set MONGODB_URI --stdin -s "kliq365.com"` then redeploy

## 3) Vercel Pro

1. https://vercel.com/studio155ths-projects/kliq365inc/settings
2. Upgrade plan when Hobby bandwidth / limits warn

## Already completed by automation

- Copied `BLOB_READ_WRITE_TOKEN` from Vercel → Railway
- Set `EMAIL_FROM`
- Set `ROLLBAR_ACCESS_TOKEN` from existing Vercel Rollbar token
- Scaled Railway service toward **2 replicas** (us-west)
- Wired Rollbar error reporting in Express
