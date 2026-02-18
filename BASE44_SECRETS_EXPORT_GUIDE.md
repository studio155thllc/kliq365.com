# Base44 KLIQ365 – Secrets Export Guide

Use this guide to export all secrets from your **Base44 KLIQ365** app (e.g. for backup or migration).

**Note:** Kliq365-Enhanced is standalone and does NOT require Base44 secrets. For what you actually need to run the app, see **REQUIRED_SECRETS_SETUP.md**.

**Base44 App ID (KLIQ365):** `695eab699f5990ca79e47683`  
**Base44 API Base URL:** `https://base44.app/api/apps/695eab699f5990ca79e47683`

---

## How to Export Secrets from Base44

1. **Log into Base44** — Go to [base44.app](https://base44.app) and sign in  
2. **Open your KLIQ365 app** — App ID: `695eab699f5990ca79e47683`  
3. **Open the Dashboard** — In the app editor, click **Dashboard**  
4. **Access secrets** — Settings → **Secrets** or **API Keys**; for integrations: **Integrations** → select each → **Credentials**  
5. **CLI option:** `base44 login` then `base44 dashboard open`

---

## Secrets Checklist

| Secret | Where in Base44 |
|--------|-----------------|
| App ID | App Settings (known: `695eab699f5990ca79e47683`) |
| App Base URL | App Settings |
| Access Token / API Key | Settings → API Keys |
| Stripe keys | Integrations → Stripe |
| OpenAI | Integrations |
| AWS S3 | Integrations (file storage) |
| JWT Secret | Backend / Security |
| Session Encryption Key | Auth / Security |

---

## Export Template

Add to `.gitignore` as `base44-secrets-export.txt`. **Never commit.**

```env
BASE44_APP_ID=695eab699f5990ca79e47683
BASE44_APP_BASE_URL=
BASE44_ACCESS_TOKEN=
VITE_BASE44_APP_ID=
VITE_BASE44_APP_BASE_URL=
VITE_BASE44_ACCESS_TOKEN=
JWT_SECRET=
STRIPE_API_KEY=
OPENAI_API_KEY=
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
```

---

## After Export

- **Standalone backend:** Set `JWT_SECRET` in `backend/.env`; add other keys to Vercel/Railway env vars.  
- **Base44 API:** Set `VITE_BASE44_*` in `.env.local` or your host’s environment variables.

---

**Security:** Store secrets in a password manager or secrets vault. Never commit them to git.
