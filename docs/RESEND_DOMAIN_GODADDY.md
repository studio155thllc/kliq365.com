# Verify kliq365.com in Resend (GoDaddy DNS)

Password-reset **inbox delivery** stays blocked until Resend marks `kliq365.com` **Verified**. DNS for this domain is at **GoDaddy** (`ns73.domaincontrol.com`), not Vercel.

Until then, production still works: `/forgot-password` shows **Open reset link** (`PASSWORD_RESET_RETURN_LINK=true` on Railway).

## Steps (about 10 minutes)

1. Open [Resend → Domains](https://resend.com/domains) (full-access account; send-only API keys cannot manage domains).
2. Add domain **`kliq365.com`** if it is missing.
3. Copy the DNS records Resend shows (typically SPF TXT, DKIM CNAMEs, and optional MX for inbound).
4. In [GoDaddy DNS](https://dcc.godaddy.com/) → **kliq365.com** → **DNS** → **Manage DNS**, add each record exactly as Resend lists (host/name and value).
5. Back in Resend, click **Verify**. Status must become **Verified** (can take a few minutes after DNS propagates).
6. Keep Railway `EMAIL_FROM=KLIQ365 <noreply@kliq365.com>` (or another address on the verified domain).
7. Optional after inbox works: set `PASSWORD_RESET_RETURN_LINK=false` so reset URLs are not returned in the API response.
8. Test: https://kliq365.com/forgot-password → confirm mail arrives (check spam).

## Test-only shortcut (not for real users)

`EMAIL_FROM=KLIQ365 <beth.t@example.com>` only delivers to the email on your Resend account. Do not use this as the production from-address for members.
