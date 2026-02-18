# Import from Base44 KLIQ365

Import **ChessGame**, **ChessInvite**, **ChessMessage**, **AdCampaign**, **JobListing**, **JobTemplate**, **JobPostingDraft**, **Group**, and **Game** from Base44 KLIQ365.

## Group Schema (Base44)

| Field | Type | Description |
|-------|------|--------------|
| name | string | Group name |
| description | string | Group description |
| type | public, private, secret | Default: public |
| category | general, gaming, technology, etc. | |
| admin_email, admin_name | string | |
| members | array | email, name, role (admin, moderator, member), joined_at |
| member_count | number | |
| pending_requests | array | Join requests for private groups |
| rules | string | Group rules |
| tags | string[] | Interest tags |
| live_streams | string[] | Active stream IDs |

## JobPostingDraft Schema (Base44)

| Field | Type | Description |
|-------|------|--------------|
| title | string | Job title |
| description | string | Full job description (AI-generated) |
| template_id | string | ID of template used |
| keywords_used | string[] | Keywords used for generation |
| skills_required | string[] | Required skills |
| location | string | Job location |
| salary_min, salary_max | number | |
| status | draft, pending_review, approved, rejected, posted | Default: draft |
| created_by | string | Developer who created it |
| reviewed_by | string | Admin who reviewed it |
| review_notes | string | Review feedback |
| posted_date | string | When job was posted |

## JobTemplate Schema (Base44)

| Field | Type | Description |
|-------|------|--------------|
| template_name | string | Name of job template |
| job_type | engineering, design, marketing, sales, support, operations, management | |
| department | string | Department or team |
| base_description | string | Base description with placeholders |
| responsibilities_template | string[] | Template responsibilities |
| required_skills | string[] | Required skills |
| nice_to_have | string[] | Nice to have skills |
| salary_range_min, salary_range_max | number | |
| location | string | |
| employment_type | full_time, part_time, contract, remote | |
| is_active | boolean | Default: true |

## JobListing Schema (Base44)

| Field | Type | Description |
|-------|------|--------------|
| employer_email | string | Employer email |
| employer_name | string | Employer/company name |
| company_name | string | Company name |
| job_title | string | Job title |
| job_description | string | Job description |
| job_type | full_time, part_time, contract, temporary, internship | |
| category | technology, healthcare, education, retail, etc. | |
| salary_min, salary_max | number | Salary range |
| salary_type | hourly, annual, project | Default: annual |
| state, city, address | string | Location |
| remote_option | boolean | Remote work available |
| requirements, benefits | string | |
| contact_email, contact_phone | string | |
| application_url | string | External apply URL |
| status | active, filled, closed | Default: active |
| views_count, applicants_count | number | |

## AdCampaign Schema (Base44)

| Field | Type | Description |
|-------|------|--------------|
| advertiser_email | string | Advertiser email |
| campaign_name | string | Campaign name |
| objective | brand_awareness, traffic, engagement, conversions, app_installs | Default: brand_awareness |
| status | draft, active, paused, completed | Default: draft |
| budget | number | Daily budget (USD) |
| total_budget | number | Total campaign budget |
| spent | number | Amount spent (default: 0) |
| start_date | string | ISO date-time |
| end_date | string | ISO date-time |
| targeting | object | age_min, age_max, genders, locations, interests, devices |
| total_impressions | number | |
| total_clicks | number | |
| total_conversions | number | |

## ChessMessage Schema (Base44)

| Field | Type | Description |
|-------|------|--------------|
| game_id | string | ID of the chess game |
| sender_email | string | Email of message sender |
| sender_name | string | Name of sender |
| message | string | Message content |

## ChessInvite Schema (Base44)

| Field | Type | Description |
|-------|------|--------------|
| from_email | string | Email of player sending the invite |
| from_name | string | Name of sender |
| to_email | string | Email of player receiving the invite |
| to_name | string | Name of recipient |
| status | "pending" \| "accepted" \| "declined" | Default: pending |
| game_id | string | ID of created game if accepted |

## ChessGame Schema (Base44)

| Field | Type | Description |
|-------|------|--------------|
| white_player_email | string | Email of white player |
| white_player_name | string | |
| black_player_email | string | Email of black player or 'AI' |
| black_player_name | string | |
| fen | string | Board position (FEN notation) |
| current_turn | "white" \| "black" | |
| status | pending, waiting, active, checkmate, stalemate, draw, resigned, declined | |
| winner | string | Email of winner |
| ai_difficulty | novice, easy, medium, hard, expert, master | |
| game_type | "ai" \| "friend" | |
| move_history | string[] | Move notation |

---

## Quick Start

```bash
# ChessGame entity (chess matches)
BASE44_ACCESS_TOKEN=your_token npm run import:games

# From manual JSON export
npm run import:games -- --file=./chess-games-export.json

# Force entity type
npm run import:games -- --file=./export.json --entity=ChessGame
npm run import:games -- --file=./messages.json --entity=ChessMessage
npm run import:games -- --file=./ad-campaigns.json --entity=AdCampaign
npm run import:games -- --file=./jobs.json --entity=JobListing
npm run import:games -- --file=./job-templates.json --entity=JobTemplate
npm run import:games -- --file=./job-drafts.json --entity=JobPostingDraft
npm run import:games -- --file=./groups.json --entity=Group
```

---

## Option A: Fetch from Base44 API

1. **Get your Base44 API token**
   - Log in at [base44.app](https://base44.app)
   - Go to your KLIQ365 app
   - Settings → API Keys / Secrets
   - Create or copy an access token

2. **Run the import**
   ```bash
   BASE44_ACCESS_TOKEN=your_token npm run import:games
   ```

3. **Entity names** – The script tries: `Game`, `Games`, `ChessGame`, `chessGames`. If your Base44 entity has a different name, edit `scripts/importGamesFromBase44.js` and add it to `ENTITY_NAMES`.

---

## Option B: Manual Export (JSON)

1. **Export from Base44**
   - Base44 Dashboard → Data
   - Open your **Game** (or games) entity
   - Export → JSON

2. **Run the import**
   ```bash
   npm run import:games -- --file=./path/to/your-games-export.json
   ```

3. **Output**
   - `src/data/seedGames.js` – used by the Gaming page
   - `backend/seedGames.json` – for backend (if used)

---

## Output

- **Gaming page** – Uses `seedGames` from `src/data/seedGames.js`
- **Default games** – Chess, Poker, Puzzles, Fortnite, Valorant, Minecraft (if no import)

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| "No BASE44_ACCESS_TOKEN" | Set env var or use `--file=` |
| "No games found" | Check entity name in Base44; try manual export |
| "File not found" | Use correct path: `--file=./games.json` |
