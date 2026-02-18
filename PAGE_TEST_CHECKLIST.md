# Page Testing Checklist

## Automated route test

```bash
npm run dev          # Start dev server (port 3000 or 3001)
npm run test:pages   # In another terminal - verifies all routes return 200
```

## Routes verified

| Route | Description |
|-------|-------------|
| `/` | Home feed |
| `/login` | Login page |
| `/register` | Registration page |
| `/profile` | Full-screen profile |
| `/discover` | Discover feed |
| `/reels` | Reels / short videos |
| `/live` | Live streams |
| `/messages` | Messages list |
| `/notifications` | Notifications |
| `/groups` | Groups |
| `/marketplace` | Marketplace |
| `/gaming` | Gaming |
| `/jobs` | Job listings |
| `/events` | Events |
| `/saved` | Saved posts |
| `/user/:username` | User profile (e.g. `/user/studio155th`) |

## Manual smoke test (optional)

1. **First visit** – Showcase page → "Get Started" → Register
2. **After sign-up** – Main app (Desktop or Mobile depending on width)
3. **Edit Profile** – Profile → Edit Profile → change name/username → Save
4. **Theme toggle** – Header sun/moon icon switches dark/light
5. **Create post** – "+" button → write → Post
6. **Story viewer** – Click any story circle with content
7. **Pin post** – On your own post, pin icon to pin to profile

## Build verification

```bash
npm run build
```

All chunks should compile without errors.
