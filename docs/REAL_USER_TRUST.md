# Real-user trust baseline (must work before “scale”)

KLIQ365 cannot compete with other social apps until these behave correctly every time. Status as of the latest `main` deploys:

| Capability | Status | Notes |
|------------|--------|--------|
| Login = only your account | Fixed | JWT cleared on logout; hydrate only from token |
| Logout does not leave another face as “me” | Fixed | Guest avatar blank/placeholder; sync storage cleared |
| Forgot password discoverable | Fixed | Stronger CTA on `/login` |
| Reset when Resend domain unverified | Fixed | API returns `resetUrl` + “Open reset link” if email fails |
| Password email actually arrives | Needs you | Verify `kliq365.com` in [Resend Domains](https://resend.com/domains), or users use the on-page reset link |
| Mongo + Redis healthy | OK | Deep health gate green; 2 API replicas |
| Blob uploads durable | OK | Token on Railway + Vercel |

## Verify on production (5 minutes)

1. Incognito → Login as yourself → Profile shows **you**.
2. Logout → hard refresh → Showcase/guest, **not** another member’s photo.
3. `/forgot-password` → if inbox empty, use **Open reset link** on the success screen until Resend domain is verified.
4. Visit `/user/someoneelse` → their profile; your Profile tab still you (when logged in) or guest (when logged out).

## Still later (not blockers for “real users” identity)

- Vercel Pro when Hobby limits hit
- Atlas upgrade when Railway Mongo limits hit
- Migrate remaining in-memory entities (DMs, etc.) to Mongo
