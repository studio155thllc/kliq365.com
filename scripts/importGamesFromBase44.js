#!/usr/bin/env node
/**
 * Import all games from Base44 KLIQ365.
 *
 * Option A - Fetch from Base44 API (requires env):
 *   BASE44_APP_ID=695eab699f5990ca79e47683
 *   BASE44_ACCESS_TOKEN=your_token
 *   node scripts/importGamesFromBase44.js
 *
 * Option B - Load from manual export (JSON file):
 *   Base44 Dashboard → Data → Game entity → Export → JSON
 *   node scripts/importGamesFromBase44.js --file=path/to/games-export.json
 *
 * Output: src/data/seedGames.js (and optionally backend/seedGames.json)
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_ID = process.env.BASE44_APP_ID || '695eab699f5990ca79e47683';
const TOKEN = process.env.BASE44_ACCESS_TOKEN || process.env.BASE44_API_KEY;

// Base44 entities: Chess*, Game, AdCampaign, JobListing
const CHESS_ENTITIES = ['ChessGame', 'chessGames', 'ChessInvite', 'chessInvites', 'ChessMessage', 'chessMessages'];
const GAME_ENTITIES = ['Game', 'Games'];
const AD_ENTITIES = ['AdCampaign', 'adCampaigns'];
const JOB_ENTITIES = ['JobListing', 'jobListings', 'JobTemplate', 'jobTemplates', 'JobPostingDraft', 'jobPostingDrafts'];
const GROUP_ENTITIES = ['Group', 'Groups'];
const ENTITY_NAMES = [...CHESS_ENTITIES, ...AD_ENTITIES, ...JOB_ENTITIES, ...GROUP_ENTITIES, ...GAME_ENTITIES];

async function fetchFromBase44Api() {
  if (!TOKEN) {
    console.log('No BASE44_ACCESS_TOKEN or BASE44_API_KEY. Use --file= for manual import.');
    return null;
  }

  const baseUrl = `https://base44.app/api/apps/${APP_ID}`;
  const headers = {
    Authorization: `Bearer ${TOKEN}`,
    'Content-Type': 'application/json',
  };

  for (const entity of ENTITY_NAMES) {
    try {
      const url = `${baseUrl}/entities/${entity}`;
      const res = await fetch(url, { headers });
      if (!res.ok) continue;
      const data = await res.json();
      const items = Array.isArray(data) ? data : data.results || data.items || data.data || [];
      if (items.length > 0) {
        console.log(`✓ Fetched ${items.length} records from Base44 entity "${entity}"`);
        return { entity, items };
      }
    } catch (e) {
      // try next entity
    }
  }

  console.log('Base44 API: no games found. Try --file= with manual export.');
  return null;
}

function loadFromFile(filePath) {
  const resolved = path.resolve(process.cwd(), filePath);
  if (!fs.existsSync(resolved)) {
    throw new Error(`File not found: ${resolved}`);
  }
  const raw = fs.readFileSync(resolved, 'utf8');
  const data = JSON.parse(raw);
  const items = Array.isArray(data) ? data : data.results || data.items || data.data || [];
  console.log(`✓ Loaded ${items.length} games from ${filePath}`);
  return items;
}

function normalizeChessGame(raw, index) {
  const id = raw.id || raw._id || `b44_chess_${index + 1}`;
  return {
    id,
    white_player_email: raw.white_player_email || '',
    white_player_name: raw.white_player_name || 'White',
    black_player_email: raw.black_player_email || '',
    black_player_name: raw.black_player_name || 'Black',
    fen: raw.fen || 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    current_turn: raw.current_turn || 'white',
    status: raw.status || 'waiting',
    winner: raw.winner || null,
    ai_difficulty: raw.ai_difficulty || null,
    ai_search_depth: raw.ai_search_depth ?? 2,
    ai_aggression: raw.ai_aggression ?? 50,
    move_history: raw.move_history || [],
    invited_player_email: raw.invited_player_email || null,
    game_type: raw.game_type || 'ai',
    created_date: raw.created_date || raw.createdAt || new Date().toISOString(),
  };
}

function normalizeGame(raw, index) {
  const id = raw.id || raw._id || `b44_game_${index + 1}`;
  return {
    id,
    name: raw.name || raw.title || raw.game_name || 'Unknown Game',
    type: raw.type || raw.category || raw.game_type || 'casual',
    description: raw.description || raw.desc || '',
    icon: raw.icon || raw.image_url || raw.thumbnail || null,
    players: raw.players || raw.min_players || 2,
    createdAt: raw.created_date || raw.createdAt || new Date().toISOString(),
    ...raw,
  };
}

function isChessGame(item) {
  return item && (item.white_player_email != null || item.white_player_name != null || item.fen != null);
}

function isChessInvite(item) {
  return item && (item.from_email != null || item.to_email != null);
}

function isChessMessage(item) {
  return item && (item.game_id != null && item.sender_email != null);
}

function isAdCampaign(item) {
  return item && (item.advertiser_email != null && item.campaign_name != null);
}

function isJobListing(item) {
  return item && (item.employer_email != null && item.job_title != null);
}

function isJobTemplate(item) {
  return item && (item.template_name != null && item.base_description != null);
}

function isJobPostingDraft(item) {
  return item && (item.title != null && item.template_id != null && item.created_by != null);
}

function isGroup(item) {
  return item && (item.name != null && item.admin_email != null);
}

function normalizeGroup(raw, index) {
  const id = raw.id || raw._id || `b44_group_${index + 1}`;
  return {
    id,
    name: raw.name || '',
    description: raw.description || '',
    cover_photo: raw.cover_photo || '',
    profile_photo: raw.profile_photo || '',
    type: raw.type || 'public',
    category: raw.category || 'general',
    admin_email: raw.admin_email || '',
    admin_name: raw.admin_name || '',
    members: raw.members || [],
    member_count: raw.member_count ?? 1,
    pending_requests: raw.pending_requests || [],
    rules: raw.rules || '',
    tags: raw.tags || [],
    live_streams: raw.live_streams || [],
    created_date: raw.created_date || raw.createdAt || new Date().toISOString(),
  };
}

function normalizeJobPostingDraft(raw, index) {
  const id = raw.id || raw._id || `b44_draft_${index + 1}`;
  return {
    id,
    title: raw.title || '',
    description: raw.description || '',
    template_id: raw.template_id || '',
    keywords_used: raw.keywords_used || [],
    skills_required: raw.skills_required || [],
    location: raw.location || '',
    salary_min: raw.salary_min ?? null,
    salary_max: raw.salary_max ?? null,
    status: raw.status || 'draft',
    created_by: raw.created_by || '',
    reviewed_by: raw.reviewed_by || null,
    review_notes: raw.review_notes || '',
    posted_date: raw.posted_date || null,
    created_date: raw.created_date || raw.createdAt || new Date().toISOString(),
  };
}

function normalizeJobTemplate(raw, index) {
  const id = raw.id || raw._id || `b44_tpl_${index + 1}`;
  return {
    id,
    template_name: raw.template_name || '',
    job_type: raw.job_type || 'engineering',
    department: raw.department || '',
    base_description: raw.base_description || '',
    responsibilities_template: raw.responsibilities_template || [],
    required_skills: raw.required_skills || [],
    nice_to_have: raw.nice_to_have || [],
    salary_range_min: raw.salary_range_min ?? null,
    salary_range_max: raw.salary_range_max ?? null,
    location: raw.location || '',
    employment_type: raw.employment_type || 'full_time',
    is_active: raw.is_active ?? true,
    created_date: raw.created_date || raw.createdAt || new Date().toISOString(),
  };
}

function normalizeJobListing(raw, index) {
  const id = raw.id || raw._id || `b44_job_${index + 1}`;
  return {
    id,
    employer_email: raw.employer_email || '',
    employer_name: raw.employer_name || '',
    company_name: raw.company_name || '',
    job_title: raw.job_title || '',
    job_description: raw.job_description || '',
    job_type: raw.job_type || 'full_time',
    category: raw.category || 'other',
    salary_min: raw.salary_min ?? null,
    salary_max: raw.salary_max ?? null,
    salary_type: raw.salary_type || 'annual',
    state: raw.state || '',
    city: raw.city || '',
    address: raw.address || '',
    remote_option: raw.remote_option ?? false,
    requirements: raw.requirements || '',
    benefits: raw.benefits || '',
    contact_email: raw.contact_email || raw.employer_email || '',
    contact_phone: raw.contact_phone || '',
    application_url: raw.application_url || '',
    status: raw.status || 'active',
    views_count: raw.views_count ?? 0,
    applicants_count: raw.applicants_count ?? 0,
    created_date: raw.created_date || raw.createdAt || new Date().toISOString(),
  };
}

function normalizeAdCampaign(raw, index) {
  const id = raw.id || raw._id || `b44_ad_${index + 1}`;
  const defaultTargeting = {
    age_min: 18,
    age_max: 65,
    genders: ['all'],
    locations: [],
    interests: [],
    devices: ['mobile', 'desktop'],
  };
  return {
    id,
    advertiser_email: raw.advertiser_email || '',
    campaign_name: raw.campaign_name || '',
    objective: raw.objective || 'brand_awareness',
    status: raw.status || 'draft',
    budget: raw.budget ?? 0,
    total_budget: raw.total_budget ?? raw.budget ?? 0,
    spent: raw.spent ?? 0,
    start_date: raw.start_date || null,
    end_date: raw.end_date || null,
    targeting: { ...defaultTargeting, ...(raw.targeting || {}) },
    total_impressions: raw.total_impressions ?? 0,
    total_clicks: raw.total_clicks ?? 0,
    total_conversions: raw.total_conversions ?? 0,
    created_date: raw.created_date || raw.createdAt || new Date().toISOString(),
  };
}

function normalizeChessMessage(raw, index) {
  const id = raw.id || raw._id || `b44_msg_${index + 1}`;
  return {
    id,
    game_id: raw.game_id || '',
    sender_email: raw.sender_email || '',
    sender_name: raw.sender_name || '',
    message: raw.message || '',
    created_date: raw.created_date || raw.createdAt || new Date().toISOString(),
  };
}

function normalizeChessInvite(raw, index) {
  const id = raw.id || raw._id || `b44_invite_${index + 1}`;
  return {
    id,
    from_email: raw.from_email || '',
    from_name: raw.from_name || '',
    to_email: raw.to_email || '',
    to_name: raw.to_name || '',
    status: raw.status || 'pending',
    game_id: raw.game_id || null,
    created_date: raw.created_date || raw.createdAt || new Date().toISOString(),
  };
}

function generateSeedChessGamesJs(games) {
  return `/**
 * KLIQ365 chess games - imported from Base44 ChessGame entity.
 */
export const seedChessGames = ${JSON.stringify(games, null, 2)};

export default seedChessGames;
`;
}

function generateSeedChessInvitesJs(invites) {
  return `/**
 * KLIQ365 chess invites - imported from Base44 ChessInvite entity.
 */
export const seedChessInvites = ${JSON.stringify(invites, null, 2)};

export default seedChessInvites;
`;
}

function generateSeedChessMessagesJs(messages) {
  return `/**
 * KLIQ365 chess messages - imported from Base44 ChessMessage entity.
 */
export const seedChessMessages = ${JSON.stringify(messages, null, 2)};

export default seedChessMessages;
`;
}

function generateSeedAdCampaignsJs(campaigns) {
  return `/**
 * KLIQ365 ad campaigns - imported from Base44 AdCampaign entity.
 */
export const seedAdCampaigns = ${JSON.stringify(campaigns, null, 2)};

export default seedAdCampaigns;
`;
}

function generateSeedJobListingsJs(listings) {
  return `/**
 * KLIQ365 job listings - imported from Base44 JobListing entity.
 */
export const seedJobListings = ${JSON.stringify(listings, null, 2)};

export default seedJobListings;
`;
}

function generateSeedJobTemplatesJs(templates) {
  return `/**
 * KLIQ365 job templates - imported from Base44 JobTemplate entity.
 */
export const seedJobTemplates = ${JSON.stringify(templates, null, 2)};

export default seedJobTemplates;
`;
}

function generateSeedJobPostingDraftsJs(drafts) {
  return `/**
 * KLIQ365 job posting drafts - imported from Base44 JobPostingDraft entity.
 */
export const seedJobPostingDrafts = ${JSON.stringify(drafts, null, 2)};

export default seedJobPostingDrafts;
`;
}

function generateSeedGroupsJs(groups) {
  return `/**
 * KLIQ365 groups - imported from Base44 Group entity.
 */
export const seedGroups = ${JSON.stringify(groups, null, 2)};

export default seedGroups;
`;
}

function generateSeedGamesJs(games) {
  return `/**
 * KLIQ365 game types - imported from Base44.
 */
export const seedGames = ${JSON.stringify(games, null, 2)};

export default seedGames;
`;
}

function main() {
  const fileArg = process.argv.find((a) => a.startsWith('--file='));
  const entityArg = process.argv.find((a) => a.startsWith('--entity='));
  const filePath = fileArg ? fileArg.split('=')[1] : null;
  const forceEntity = entityArg ? entityArg.split('=')[1] : null;

  (async () => {
    let result = null; // { entity, items } or just items for file

    if (filePath) {
      const items = loadFromFile(filePath);
      let entity = 'Game';
      if (forceEntity) entity = forceEntity;
      else if (items[0] && isGroup(items[0])) entity = 'Group';
      else if (items[0] && isJobPostingDraft(items[0])) entity = 'JobPostingDraft';
      else if (items[0] && isJobTemplate(items[0])) entity = 'JobTemplate';
      else if (items[0] && isJobListing(items[0])) entity = 'JobListing';
      else if (items[0] && isAdCampaign(items[0])) entity = 'AdCampaign';
      else if (items[0] && isChessMessage(items[0])) entity = 'ChessMessage';
      else if (items[0] && isChessInvite(items[0])) entity = 'ChessInvite';
      else if (items[0] && isChessGame(items[0])) entity = 'ChessGame';
      result = { entity, items };
    } else {
      result = await fetchFromBase44Api();
    }

    if (result && result.items && result.items.length > 0) {
      const { entity, items } = result;
      const outDir = path.join(__dirname, '..', 'src', 'data');

      if (entity === 'Group' || (items[0] && isGroup(items[0]))) {
        const normalized = items.map((g, i) => normalizeGroup(g, i));
        const outPath = path.join(outDir, 'seedGroups.js');
        fs.mkdirSync(outDir, { recursive: true });
        fs.writeFileSync(outPath, generateSeedGroupsJs(normalized), 'utf8');
        console.log(`\n✅ Wrote ${normalized.length} groups to ${outPath}`);

        const backendPath = path.join(__dirname, '..', 'backend', 'seedGroups.json');
        fs.writeFileSync(backendPath, JSON.stringify(normalized, null, 2), 'utf8');
        console.log(`✅ Wrote backend/seedGroups.json`);
      } else if (entity === 'JobPostingDraft' || (items[0] && isJobPostingDraft(items[0]))) {
        const normalized = items.map((g, i) => normalizeJobPostingDraft(g, i));
        const outPath = path.join(outDir, 'seedJobPostingDrafts.js');
        fs.mkdirSync(outDir, { recursive: true });
        fs.writeFileSync(outPath, generateSeedJobPostingDraftsJs(normalized), 'utf8');
        console.log(`\n✅ Wrote ${normalized.length} job posting drafts to ${outPath}`);

        const backendPath = path.join(__dirname, '..', 'backend', 'seedJobPostingDrafts.json');
        fs.writeFileSync(backendPath, JSON.stringify(normalized, null, 2), 'utf8');
        console.log(`✅ Wrote backend/seedJobPostingDrafts.json`);
      } else if (entity === 'JobTemplate' || (items[0] && isJobTemplate(items[0]))) {
        const normalized = items.map((g, i) => normalizeJobTemplate(g, i));
        const outPath = path.join(outDir, 'seedJobTemplates.js');
        fs.mkdirSync(outDir, { recursive: true });
        fs.writeFileSync(outPath, generateSeedJobTemplatesJs(normalized), 'utf8');
        console.log(`\n✅ Wrote ${normalized.length} job templates to ${outPath}`);

        const backendPath = path.join(__dirname, '..', 'backend', 'seedJobTemplates.json');
        fs.writeFileSync(backendPath, JSON.stringify(normalized, null, 2), 'utf8');
        console.log(`✅ Wrote backend/seedJobTemplates.json`);
      } else if (entity === 'JobListing' || (items[0] && isJobListing(items[0]))) {
        const normalized = items.map((g, i) => normalizeJobListing(g, i));
        const outPath = path.join(outDir, 'seedJobListings.js');
        fs.mkdirSync(outDir, { recursive: true });
        fs.writeFileSync(outPath, generateSeedJobListingsJs(normalized), 'utf8');
        console.log(`\n✅ Wrote ${normalized.length} job listings to ${outPath}`);

        const backendPath = path.join(__dirname, '..', 'backend', 'seedJobListings.json');
        fs.writeFileSync(backendPath, JSON.stringify(normalized, null, 2), 'utf8');
        console.log(`✅ Wrote backend/seedJobListings.json`);
      } else if (entity === 'AdCampaign' || (items[0] && isAdCampaign(items[0]))) {
        const normalized = items.map((g, i) => normalizeAdCampaign(g, i));
        const outPath = path.join(outDir, 'seedAdCampaigns.js');
        fs.mkdirSync(outDir, { recursive: true });
        fs.writeFileSync(outPath, generateSeedAdCampaignsJs(normalized), 'utf8');
        console.log(`\n✅ Wrote ${normalized.length} ad campaigns to ${outPath}`);

        const backendPath = path.join(__dirname, '..', 'backend', 'seedAdCampaigns.json');
        fs.writeFileSync(backendPath, JSON.stringify(normalized, null, 2), 'utf8');
        console.log(`✅ Wrote backend/seedAdCampaigns.json`);
      } else if (entity === 'ChessMessage' || (items[0] && isChessMessage(items[0]))) {
        const normalized = items.map((g, i) => normalizeChessMessage(g, i));
        const outPath = path.join(outDir, 'seedChessMessages.js');
        fs.mkdirSync(outDir, { recursive: true });
        fs.writeFileSync(outPath, generateSeedChessMessagesJs(normalized), 'utf8');
        console.log(`\n✅ Wrote ${normalized.length} chess messages to ${outPath}`);

        const backendPath = path.join(__dirname, '..', 'backend', 'seedChessMessages.json');
        fs.writeFileSync(backendPath, JSON.stringify(normalized, null, 2), 'utf8');
        console.log(`✅ Wrote backend/seedChessMessages.json`);
      } else if (entity === 'ChessInvite' || (items[0] && isChessInvite(items[0]))) {
        const normalized = items.map((g, i) => normalizeChessInvite(g, i));
        const outPath = path.join(outDir, 'seedChessInvites.js');
        fs.mkdirSync(outDir, { recursive: true });
        fs.writeFileSync(outPath, generateSeedChessInvitesJs(normalized), 'utf8');
        console.log(`\n✅ Wrote ${normalized.length} chess invites to ${outPath}`);

        const backendPath = path.join(__dirname, '..', 'backend', 'seedChessInvites.json');
        fs.writeFileSync(backendPath, JSON.stringify(normalized, null, 2), 'utf8');
        console.log(`✅ Wrote backend/seedChessInvites.json`);
      } else if (entity === 'ChessGame' || (items[0] && isChessGame(items[0]))) {
        const normalized = items.map((g, i) => normalizeChessGame(g, i));
        const outPath = path.join(outDir, 'seedChessGames.js');
        fs.mkdirSync(outDir, { recursive: true });
        fs.writeFileSync(outPath, generateSeedChessGamesJs(normalized), 'utf8');
        console.log(`\n✅ Wrote ${normalized.length} chess games to ${outPath}`);

        const backendPath = path.join(__dirname, '..', 'backend', 'seedChessGames.json');
        fs.writeFileSync(backendPath, JSON.stringify(normalized, null, 2), 'utf8');
        console.log(`✅ Wrote backend/seedChessGames.json`);
      } else {
        const normalized = items.map((g, i) => normalizeGame(g, i));
        const outPath = path.join(outDir, 'seedGames.js');
        fs.mkdirSync(outDir, { recursive: true });
        fs.writeFileSync(outPath, generateSeedGamesJs(normalized), 'utf8');
        console.log(`\n✅ Wrote ${normalized.length} games to ${outPath}`);

        const backendPath = path.join(__dirname, '..', 'backend', 'seedGames.json');
        fs.writeFileSync(backendPath, JSON.stringify(normalized, null, 2), 'utf8');
        console.log(`✅ Wrote backend/seedGames.json`);
      }
    } else {
      console.log('\nNo games to import. Keeping existing seedGames.js.');
    }
  })().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

main();
