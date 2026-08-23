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

### 1) Resend — password-reset email (REQUIRED for inbox delivery)

`RESEND_API_KEY` alone is not enough. Railway logs showed:

`The kliq365.com domain is not verified` → Resend 403 → users got "check email" with no mail.

The current API key is **send-only** (cannot manage domains via API). DNS for `kliq365.com` is at **GoDaddy**.

**Fix delivery:** follow [RESEND_DOMAIN_GODADDY.md](./RESEND_DOMAIN_GODADDY.md) (Resend Domains → GoDaddy DNS → Verify).

**Test only:** `EMAIL_FROM=KLIQ365 <beth.t@example.com>` — only delivers to the Resend account email.

Until the domain is verified, the API returns `resetUrl` + **Open reset link** (`PASSWORD_RESET_RETURN_LINK=true` on Railway). After verification, set that flag to `false` if you no longer want reset URLs in API responses.

```powershell
# API key (if not already set):
npx @railway/cli variable set RESEND_API_KEY --stdin -s "kliq365.com"
# Confirm from-address matches a verified domain:
npx @railway/cli variable set EMAIL_FROM "KLIQ365 <noreply@kliq365.com>" -s "kliq365.com"
npx @railway/cli up -s "kliq365.com"
```

Then test https://kliq365.com/forgot-password

### 2) Vercel Pro (when Hobby limits warn)

https://vercel.com/studio155ths-projects/kliq365inc/settings → upgrade plan

### 3) Atlas (optional)

Railway Mongo is already green. Move to Atlas M10+ later for backups — see `docs/SCALE_RUNBOOK.md`.

## Paste your Resend key in chat

If you paste a `re_...` key here, it can be set on Railway for you (do not commit keys to git).
