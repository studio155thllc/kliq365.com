# Remaining scale tasks

Automation finished most wiring. Only items that need **your** vendor accounts remain.

## Done (live)

| Item | Status |
|------|--------|
| Mongo + Redis on Railway | Healthy (`/api/health?deep=1`) |
| `BLOB_READ_WRITE_TOKEN` on Railway | Copied from Vercel Blob store `Kliq365pub` |
| `EMAIL_FROM` | `KLIQ365 <noreply@kliq365.com>` |
| `ROLLBAR_ACCESS_TOKEN` | Wired from existing Vercel Rollbar token + Express reporter |
| API replicas | **2** in US West |
| Scale code (Redis calls, Blob uploads, rate limits) | Deployed |

## You must do

### 1) Resend — password-reset email

```powershell
# 1. Create key at https://resend.com → API Keys
# 2. Set on Railway (paste key, Enter):
npx @railway/cli variable set RESEND_API_KEY --stdin -s "kliq365.com"
# 3. Redeploy:
npx @railway/cli up -s "kliq365.com"
```

Then test https://kliq365.com/forgot-password

### 2) Vercel Pro (when Hobby limits warn)

https://vercel.com/studio155ths-projects/kliq365inc/settings → upgrade plan

### 3) Atlas (optional)

Railway Mongo is already green. Move to Atlas M10+ later for backups — see `docs/SCALE_RUNBOOK.md`.

## Paste your Resend key in chat

If you paste a `re_...` key here, it can be set on Railway for you (do not commit keys to git).
