# Verify kliq365.com in Resend (GoDaddy DNS)

**Status: Verified** — `kliq365.com` is verified in Resend (DKIM + SPF). Password-reset emails send from `KLIQ365 <noreply@kliq365.com>`.

DNS is at **GoDaddy** (`ns73.domaincontrol.com`). Records were applied via Domain Connect / GoDaddy DNS.

## If you ever re-verify

1. [Resend → Domains](https://resend.com/domains) → `kliq365.com`
2. Prefer **Auto Configure** (Domain Connect → authorize GoDaddy)
3. Or add the DKIM/SPF records Resend shows manually in GoDaddy DNS
4. Click **Verify DNS Records** until status is Verified
5. Keep Railway `EMAIL_FROM=KLIQ365 <noreply@kliq365.com>`
6. After inbox works, `PASSWORD_RESET_RETURN_LINK=false` so reset URLs are not returned in API responses

## Test-only shortcut (not for real users)

`EMAIL_FROM=KLIQ365 <beth.t@example.com>` only delivers to the email on your Resend account.
