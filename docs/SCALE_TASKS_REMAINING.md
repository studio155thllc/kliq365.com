# Remaining scale tasks

Automation finished most wiring. Only items that need **your** vendor accounts remain.

## Done (live)

| Item | Status |
|------|--------|
| Mongo + Redis on Railway | Healthy (`/api/health?deep=1`) |
| `BLOB_READ_WRITE_TOKEN` on Railway | Copied from Vercel Blob store |
| `EMAIL_FROM` | `KLIQ365 <noreply@kliq365.com>` |
| Resend domain `kliq365.com` | Verified |
| `PASSWORD_RESET_RETURN_LINK` | `false` in production |
| Durable DMs | Mongo `messages` + `/api/messages*` |
| Prod boot gates | Requires Mongo + Redis + Blob (override with `ALLOW_*`) |
| `ROLLBAR_ACCESS_TOKEN` | Wired |
| API replicas | **2** in US West |

## You must do (ops only — not code)

### 1) Vercel Pro (when Hobby limits warn)

https://vercel.com/studio155ths-projects/kliq365inc/settings → upgrade plan

### 2) Atlas (optional)

Railway Mongo is already green. Move to Atlas M10+ later for backups — see `docs/SCALE_RUNBOOK.md`.

### 3) Traction metrics for investors

Signups, DAU, D1/D7 retention — product analytics outside this repo.
