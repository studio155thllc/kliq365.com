# Real-user trust baseline (must work before “scale”)

KLIQ365 cannot compete with other social apps until these behave correctly every time. Status as of the latest `main` deploys:

| Capability | Status | Notes |
|------------|--------|--------|
| Login = only your account | Fixed | JWT cleared on logout; hydrate only from token |
| Logout does not leave another face as “me” | Fixed | Guest avatar blank; sync storage cleared; showcase = brand only |
| Remember me choice | Fixed | localStorage vs sessionStorage; password never stored by app |
| Forgot password discoverable | Fixed | Stronger CTA on `/login` |
| Password email actually arrives | Fixed | `kliq365.com` verified in Resend; retries + outbox |
| Direct messages durable | Fixed | Mongo `messages` collection; inbox syncs across devices |
| Mongo + Redis healthy | OK | Deep health gate; production refuses boot without them |
| Blob uploads durable | OK | Production refuses disk fallback without Blob token |
| `/user/someoneelse` while guest | Fixed | Public profile routes load without requiring “has entered” |

## Verify on production (5 minutes)

1. Incognito → Login as yourself → Profile shows **you**.
2. Logout → hard refresh → Showcase/guest, **not** another member’s photo.
3. `/forgot-password` → check inbox (and spam) for the reset email from `noreply@kliq365.com`.
4. Message another user → refresh / other device → thread still there.
5. Visit `/user/someoneelse` → their profile; your Profile tab still you (when logged in) or guest (when logged out).

## Still later (ops / growth — not code blockers)

- Vercel Pro when Hobby limits hit
- Atlas upgrade when Railway Mongo limits hit
- Migrate remaining niche entities (chess invites, marketplace drafts, etc.) off in-memory generic CRUD when those features go primary
