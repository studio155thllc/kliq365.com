# KLIQ365 brand & anti-impersonation

Code cannot make fake domains “impossible” on the open internet. This stack makes the **official** product verifiable, blocks cloned SPAs on foreign hosts, and gives you a clear enforcement path.

## What the product does

| Control | Where |
|--------|--------|
| Official hosts only (blocks typosquat clones of the SPA) | `OfficialDomainGuard` in `src/main.jsx` |
| Public verify page | https://kliq365.com/official |
| Machine-readable brand file | `/.well-known/kliq365-brand.json` |
| Security / abuse contact | `/.well-known/security.txt` → `privacy@kliq365.com` |
| Organization schema always points at kliq365.com | `getOrganizationSchema()` |

Allowed hosts for the SPA: `kliq365.com`, `www.kliq365.com`, `localhost`, `*.vercel.app`, plus optional `VITE_ALLOWED_HOSTS`.

## What you must do operationally

1. **Mailbox** — Monitor `privacy@kliq365.com` (used for abuse/phishing reports). Optionally add `security@kliq365.com` as a forwarder.
2. **Domain defense (GoDaddy / registrar)**
   - Enable domain lock + 2FA on the registrar account.
   - Consider buying high-risk typosquats if available (`kliqs365.com`, `kliq365.net`, `kliq-365.com`, etc.) and redirect them to `https://kliq365.com`.
3. **Google**
   - [Search Console](https://search.google.com/search-console) for `kliq365.com` — submit sitemap.
   - Report phishing: [Google Safe Browsing](https://safebrowsing.google.com/safebrowsing/reportinfo/) / [Report phishing](https://support.google.com/websearch/answer/106318).
4. **Hosting / CDN abuse**
   - Vercel, Cloudflare, Netlify, etc. each have phishing/abuse report forms for clone sites on their networks.
5. **App stores / social**
   - Report fake app listings and impostor social profiles with a link to `/official`.
6. **Trademark** (lawyer / USPTO or your counsel)
   - Register the mark where you operate; use it for UDRP / registrar takedowns of bad-faith domains.

## Quick verify checklist for users

- Address bar shows `https://kliq365.com`
- https://kliq365.com/official matches
- https://kliq365.com/.well-known/kliq365-brand.json lists the same hosts
