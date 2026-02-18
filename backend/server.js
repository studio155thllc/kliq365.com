// Simple Express Backend - Replaces Base44
// Run with: npm run backend (from project root) or npm start (from backend/)
const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this-in-production';

// Create uploads directory
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Middleware
app.use(cors({ origin: true }));
app.use(express.json());
app.use('/uploads', express.static(uploadsDir));

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.bin';
    cb(null, file.fieldname + '-' + Date.now() + '-' + Math.round(Math.random() * 1E9) + ext);
  }
});
const upload = multer({ storage });

const db = {
  users: [],
  posts: [],
  comments: [],
  notifications: [],
  savedPosts: [],
  messages: [],
  groups: [],
  events: [],
  jobs: [],
  listings: [],
  streams: [],
  follows: [],
  reactions: [],
  chessGames: [],
  chessInvites: [],
  chessMessages: [],
  adCampaigns: [],
  jobTemplates: [],
  jobPostingDrafts: [],
};

const authMiddleware = (req, res, next) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ message: 'No token provided' });
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.userId = decoded.userId;
    req.user = db.users.find(u => u.id === decoded.userId);
    if (!req.user) return res.status(401).json({ message: 'User not found' });
    next();
  } catch {
    return res.status(401).json({ message: 'Invalid token' });
  }
};

app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password, name, username } = req.body;
    if (db.users.find(u => u.email === email)) {
      return res.status(400).json({ message: 'User already exists' });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = {
      id: Date.now().toString(),
      email,
      password: hashedPassword,
      name: name || email.split('@')[0],
      username: username || email.split('@')[0],
      full_name: name || email.split('@')[0],
      bio: '',
      avatar: '',
      created_at: new Date().toISOString(),
    };
    db.users.push(user);
    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '30d' });
    const { password: _, ...out } = user;
    res.json({ token, user: out });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = db.users.find(u => u.email === email);
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '30d' });
    const { password: _, ...out } = user;
    res.json({ token, user: out });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.get('/api/auth/me', authMiddleware, (req, res) => {
  const { password, ...out } = req.user;
  res.json(out);
});

app.get('/api/:entity', authMiddleware, (req, res) => {
  const { entity } = req.params;
  const key = entity === 'user' ? 'users' : entity + 's';
  const collection = db[key] || [];
  let filtered = collection;
  Object.keys(req.query).forEach(k => {
    if (req.query[k] !== '' && req.query[k] != null) {
      filtered = filtered.filter(item => item[k] == req.query[k]);
    }
  });
  res.json(filtered);
});

app.post('/api/:entity', authMiddleware, (req, res) => {
  const { entity } = req.params;
  const key = entity === 'user' ? 'users' : entity + 's';
  const collection = db[key];
  if (!collection) return res.status(404).json({ message: 'Entity not found' });
  const item = {
    id: Date.now().toString(),
    ...req.body,
    created_at: new Date().toISOString(),
    author_email: req.user.email,
    author_name: req.user.name || req.user.full_name,
  };
  collection.push(item);
  res.json(item);
});

app.get('/api/:entity/:id', authMiddleware, (req, res) => {
  const { entity, id } = req.params;
  const key = entity === 'user' ? 'users' : entity + 's';
  const collection = db[key] || [];
  const item = collection.find(i => i.id === id);
  if (!item) return res.status(404).json({ message: 'Not found' });
  res.json(item);
});

app.put('/api/:entity/:id', authMiddleware, (req, res) => {
  const { entity, id } = req.params;
  const key = entity === 'user' ? 'users' : entity + 's';
  const collection = db[key];
  if (!collection) return res.status(404).json({ message: 'Entity not found' });
  const idx = collection.findIndex(i => i.id === id);
  if (idx === -1) return res.status(404).json({ message: 'Not found' });
  collection[idx] = { ...collection[idx], ...req.body };
  res.json(collection[idx]);
});

app.delete('/api/:entity/:id', authMiddleware, (req, res) => {
  const { entity, id } = req.params;
  const key = entity === 'user' ? 'users' : entity + 's';
  const collection = db[key];
  if (!collection) return res.status(404).json({ message: 'Entity not found' });
  const idx = collection.findIndex(i => i.id === id);
  if (idx === -1) return res.status(404).json({ message: 'Not found' });
  collection.splice(idx, 1);
  res.json({ success: true });
});

app.post('/api/upload', authMiddleware, upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
  const base = req.protocol + '://' + req.get('host');
  const fileUrl = `${base}/uploads/${req.file.filename}`;
  res.json({ url: fileUrl, file_url: fileUrl });
});

app.get('/api/users', (req, res) => {
  // Public: list all users (profiles only, no passwords)
  const users = db.users.map(({ password, ...u }) => u);
  res.json(users);
});

app.post('/api/functions/invoke', authMiddleware, (req, res) => {
  const { function: fnName, params = {} } = req.body;
  const fns = {
    getRecommendedContent: () => db.posts.slice(0, params.limit || 10),
    processVideoUpload: () => ({ success: true, videoId: Date.now().toString() }),
    analyzePostContent: () => ({ success: true, analysis: { sentiment: 'positive' } }),
  };
  if (fns[fnName]) res.json(fns[fnName](params));
  else res.status(404).json({ message: 'Function not found' });
});

// Seed chess games/invites from Base44 import (if seed files exist)
function seedChessDataIfFilesExist() {
  try {
    const gamesPath = path.join(__dirname, 'seedChessGames.json');
    if (fs.existsSync(gamesPath) && db.chessGames.length === 0) {
      const seed = JSON.parse(fs.readFileSync(gamesPath, 'utf8'));
      db.chessGames.push(...seed);
      console.log(`✅ Seeded ${seed.length} chess games from Base44`);
    }
    const invitesPath = path.join(__dirname, 'seedChessInvites.json');
    if (fs.existsSync(invitesPath) && db.chessInvites.length === 0) {
      const seed = JSON.parse(fs.readFileSync(invitesPath, 'utf8'));
      db.chessInvites.push(...seed);
      console.log(`✅ Seeded ${seed.length} chess invites from Base44`);
    }
    const messagesPath = path.join(__dirname, 'seedChessMessages.json');
    if (fs.existsSync(messagesPath) && db.chessMessages.length === 0) {
      const seed = JSON.parse(fs.readFileSync(messagesPath, 'utf8'));
      db.chessMessages.push(...seed);
      console.log(`✅ Seeded ${seed.length} chess messages from Base44`);
    }
    const adCampaignsPath = path.join(__dirname, 'seedAdCampaigns.json');
    if (fs.existsSync(adCampaignsPath) && db.adCampaigns.length === 0) {
      const seed = JSON.parse(fs.readFileSync(adCampaignsPath, 'utf8'));
      db.adCampaigns.push(...seed);
      console.log(`✅ Seeded ${seed.length} ad campaigns from Base44`);
    }
    const jobListingsPath = path.join(__dirname, 'seedJobListings.json');
    if (fs.existsSync(jobListingsPath) && db.jobs.length === 0) {
      const seed = JSON.parse(fs.readFileSync(jobListingsPath, 'utf8'));
      db.jobs.push(...seed);
      console.log(`✅ Seeded ${seed.length} job listings from Base44`);
    }
    const jobTemplatesPath = path.join(__dirname, 'seedJobTemplates.json');
    if (fs.existsSync(jobTemplatesPath) && db.jobTemplates.length === 0) {
      const seed = JSON.parse(fs.readFileSync(jobTemplatesPath, 'utf8'));
      db.jobTemplates.push(...seed);
      console.log(`✅ Seeded ${seed.length} job templates from Base44`);
    }
    const jobPostingDraftsPath = path.join(__dirname, 'seedJobPostingDrafts.json');
    if (fs.existsSync(jobPostingDraftsPath) && db.jobPostingDrafts.length === 0) {
      const seed = JSON.parse(fs.readFileSync(jobPostingDraftsPath, 'utf8'));
      db.jobPostingDrafts.push(...seed);
      console.log(`✅ Seeded ${seed.length} job posting drafts from Base44`);
    }
    const groupsPath = path.join(__dirname, 'seedGroups.json');
    if (fs.existsSync(groupsPath) && db.groups.length === 0) {
      const seed = JSON.parse(fs.readFileSync(groupsPath, 'utf8'));
      db.groups.push(...seed);
      console.log(`✅ Seeded ${seed.length} groups from Base44`);
    }
  } catch (_) {}
}

// Seed users from KLIQ365 community (on startup, if db is empty)
const DEFAULT_SEED_PASSWORD = 'Kliq365!';
async function seedUsersIfEmpty() {
  if (db.users.length > 0) return;
  try {
    const seedPath = path.join(__dirname, 'seedUsers.json');
    if (!fs.existsSync(seedPath)) return;
    const seed = JSON.parse(fs.readFileSync(seedPath, 'utf8'));
    const hashed = await bcrypt.hash(DEFAULT_SEED_PASSWORD, 10);
    for (const u of seed) {
      const email = u.email || `${u.username}@kliq365.local`;
      if (db.users.some((x) => x.email === email || x.id === u.id)) continue;
      db.users.push({
        id: u.id,
        email,
        password: hashed,
        name: u.displayName || u.name,
        username: u.username,
        full_name: u.displayName || u.name,
        avatar: u.avatar || '',
        coverPhotoUrl: u.coverPhotoUrl || '',
        role: u.role || 'user',
        verified: !!u.verified,
        created_at: new Date().toISOString(),
      });
    }
    console.log(`✅ Seeded ${db.users.length} users from KLIQ365 community (default password: ${DEFAULT_SEED_PASSWORD})`);
  } catch (err) {
    console.error('Seed failed:', err.message);
  }
}

seedUsersIfEmpty().then(() => {
  seedChessDataIfFilesExist();
  app.listen(PORT, () => {
    console.log(`🚀 KLIQ365 backend running on http://localhost:${PORT}`);
    console.log(`📁 Uploads: ${uploadsDir}`);
    console.log(`👥 Users: ${db.users.length}`);
  });
});
