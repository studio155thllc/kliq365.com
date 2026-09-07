# Ops: OpenAI + Stripe for paid full scale

Do **not** paste secret keys into chat. Set them in Railway (or your local terminal) only.

## 1) OpenAI (real Creator AI)

1. Create/open https://platform.openai.com/api-keys  
2. Create a secret key (`sk-...`) with billing enabled.  
3. On Railway → service **kliq365.com** → **Variables**, add:

| Variable | Value |
|----------|--------|
| `OPENAI_API_KEY` | your `sk-...` key |
| `OPENAI_MODEL` | `gpt-4o-mini` (optional) |
| `AI_DAILY_LIMIT` | `40` (optional) |

Or from your machine (PowerShell — you type the key when prompted):

```powershell
npx @railway/cli variable set OPENAI_API_KEY --stdin -s "kliq365.com"
# paste key, Enter, Ctrl+Z, Enter
```

4. Redeploy the API (`railway up` or push to main).  
5. Verify: log in → `/studio/ai` → Caption. Status should **not** say “template fallback”.

Also set the same `OPENAI_API_KEY` on **Vercel** if you still use `/api/ai/suggest-bio` on the SPA host (Edit Profile bio button).

---

## 2) Stripe (paid coin packs)

### Create keys
1. https://dashboard.stripe.com → turn on **Test mode** first.  
2. Developers → **API keys** → copy **Secret key** (`sk_test_...`).  
3. (Later) Switch to live keys (`sk_live_...`) for production money.

### Webhook (required for auto-credit)
1. Stripe → Developers → **Webhooks** → Add endpoint  
2. Endpoint URL:

```text
https://kliq365com-production.up.railway.app/api/gifts/stripe-webhook
```

(Use your real Railway public URL if different.)  
3. Event: `checkout.session.completed`  
4. Copy **Signing secret** (`whsec_...`)

**Production note (test mode):** endpoint `we_1U7pUiEXp9dUNwru2UspoCEY` was created and `STRIPE_WEBHOOK_SECRET` set on Railway service `kliq365.com`.

### Railway variables

| Variable | Value |
|----------|--------|
| `STRIPE_SECRET_KEY` | `sk_test_...` or `sk_live_...` |
| `STRIPE_WEBHOOK_SECRET` | `whsec_...` |
| `CREATOR_GIFT_SHARE_PERCENT` | `70` (optional) |
| `COIN_USD_CENTS` | `1` (optional; estimate display) |
| `FRONTEND_URL` | `https://kliq365.com` |

```powershell
npx @railway/cli variable set STRIPE_SECRET_KEY --stdin -s "kliq365.com"
npx @railway/cli variable set STRIPE_WEBHOOK_SECRET --stdin -s "kliq365.com"
```

Redeploy API after setting vars.

### Verify
1. `/studio/revenue` → **Buy coins** packs appear  
2. Complete a **test** Checkout payment  
3. Wallet balance increases after webhook  
4. Live room gifts spend those coins  

### Stripe Connect (creator payouts) — later
Coin packs credit the **buyer wallet**. Paying creators out of platform balance needs **Stripe Connect Express** accounts + KYC. That is a separate compliance project; revenue UI already shows estimated creator share until Connect is enabled.

---

## 3) Quick checklist

- [ ] `OPENAI_API_KEY` on Railway  
- [ ] `/studio/ai` uses OpenAI (not fallback)  
- [ ] `STRIPE_SECRET_KEY` + `STRIPE_WEBHOOK_SECRET` on Railway  
- [ ] Webhook URL hits Railway `/api/gifts/stripe-webhook`  
- [ ] Test purchase credits coins  
- [ ] (Optional) OpenAI on Vercel for profile bio button  
- [ ] (Later) Connect Express for payouts  

Gifts already work with **welcome + daily cheers** without Stripe.
