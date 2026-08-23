# Real-user trust baseline (must work before “scale”)

KLIQ365 cannot compete with other social apps until these behave correctly every time. Status as of the latest `main` deploys:

| Capability | Status | Notes |
|------------|--------|--------|
| Login = only your account | Fixed | JWT cleared on logout; hydrate only from token |
| Logout does not leave another face as “me” | Fixed | Guest avatar blank; sync storage cleared; showcase = brand only |
| Forgot password discoverable | Fixed | Stronger CTA on `/login` |
| Reset when Resend domain unverified | Fixed | API returns `resetUrl` + “Open reset link” if email fails |
| Password email actually arrives | Fixed | `kliq365.com` verified in Resend (GoDaddy DNS / Domain Connect) |
| Mongo + Redis healthy | OK | Deep health gate green; 2 API replicas |
| Blob uploads durable | OK | Token on Railway + Vercel |
| `/user/someoneelse` while guest | Fixed | Public profile routes load the app without requiring “has entered” |

## Verify on production (5 minutes)

1. Incognito → Login as yourself → Profile shows **you**.
2. Logout → hard refresh → Showcase/guest, **not** another member’s photo.
3. `/forgot-password` → check inbox (and spam) for the reset email from `noreply@kliq365.com`.
4. Visit `/user/someoneelse` → their profile; your Profile tab still you (when logged in) or guest (when logged out).

## Still later (not blockers for “real users” identity)

- Vercel Pro when Hobby limits hit
- Atlas upgrade when Railway Mongo limits hit
- Migrate remaining in-memory entities (DMs, etc.) to Mongo
