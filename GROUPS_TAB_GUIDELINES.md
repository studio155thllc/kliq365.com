# Groups Tab – Guidelines

Guidelines for the KLIQ365 Groups tab, based on the Base44 **Group** entity schema.

---

## Group Schema (Base44)

| Field | Type | Description |
|-------|------|--------------|
| name | string | Group name |
| description | string | Group description |
| cover_photo | string | Cover photo URL |
| profile_photo | string | Profile/avatar photo URL |
| type | public, private, secret | Privacy (default: public) |
| category | general, gaming, sports, technology, etc. | Default: general |
| admin_email | string | Group admin/creator email |
| admin_name | string | Group admin/creator name |
| members | array | Members with email, name, role, joined_at |
| member_count | number | Total members (default: 1) |
| pending_requests | array | Join requests for private groups |
| rules | string | Group rules and guidelines |
| tags | string[] | Interest tags |
| live_streams | string[] | Active live stream IDs |

---

## Groups Tab UX Guidelines

### Display
- **Group cards**: Show profile_photo (or cover_photo fallback), name, member_count, category badge
- **Privacy badge**: Icon for public vs private vs secret
- **Category filter**: Filter by category (gaming, technology, etc.)
- **Search**: Search by name, description, tags

### Navigation
- Clicking a group opens the group page
- Group page shows: cover, profile, name, description, rules, members, posts/activity
- "Join" / "Request" / "Leave" based on type and membership

### Moderation (Admins)
- Admins can approve/decline pending_requests
- Admins can edit rules, description, photos
- Admins can remove members
- Moderators can delete posts, mute users

### Types
- **public**: Anyone can join
- **private**: Request to join; admin approves
- **secret**: Invite-only; hidden from search

### Categories
Use for discoverability: general, gaming, sports, technology, entertainment, education, business, health, travel, food, music, art, fashion, lifestyle, community, hobby, other.

---

## Import from Base44

```bash
BASE44_ACCESS_TOKEN=xxx npm run import:games
# or
npm run import:games -- --file=./groups-export.json --entity=Group
```

Output: `src/data/seedGroups.js` and `backend/seedGroups.json`
