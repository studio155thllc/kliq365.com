// Simple Express Backend for KLIQ365
// Run with: npm run backend (from project root) or npm start (from backend/)
const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const prisma = require('./prismaClient');
const mongo = require('./db/mongo');

const app = express();
const PORT = process.env.PORT || 3001;
const isProduction = process.env.NODE_ENV === 'production';
const DEFAULT_JWT_SECRET = 'your-secret-key-change-this-in-production';
const JWT_SECRET = process.env.JWT_SECRET || DEFAULT_JWT_SECRET;

if (isProduction && JWT_SECRET === DEFAULT_JWT_SECRET) {
  console.error('❌ Production requires a strong JWT_SECRET. Set JWT_SECRET in the environment and restart.');
  process.exit(1);
}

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
  // In-memory fallback store for entities not yet migrated to Postgres.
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

const authMiddleware = async (req, res, next) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ message: 'No token provided' });
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.userId = decoded.userId;

    let user = null;
    const usersCol = await mongo.getCollection('users');
    if (usersCol) {
      user = await usersCol.findOne({ id: decoded.userId });
    } else if (prisma) {
      user = await prisma.user.findUnique({ where: { id: decoded.userId } });
    } else {
      user = db.users.find(u => u.id === decoded.userId);
    }

    if (!user) return res.status(401).json({ message: 'User not found' });

    req.user = user;
    next();
  } catch {
    return res.status(401).json({ message: 'Invalid token' });
  }
};

app.post('/api/auth/register', async (req, res) => {
  try {
    // Allow Kliq365 to scale: registration open by default. Set REGISTRATION_OPEN=false to close signups.
    if (process.env.REGISTRATION_OPEN === 'false') {
      return res.status(403).json({ message: 'Registration is currently closed' });
    }

    const { email, password, name, username } = req.body;

    const normUsername = (username || email?.split('@')[0] || '').trim().replace(/^@/, '').replace(/\s/g, '') || email?.split('@')[0];
    const usersCol = await mongo.getCollection('users');

    if (usersCol) {
      const existingByEmail = await usersCol.findOne({ email });
      if (existingByEmail) return res.status(400).json({ message: 'User already exists' });
      if (normUsername) {
        const existingByUsername = await usersCol.findOne({ username: normUsername });
        if (existingByUsername) return res.status(400).json({ message: 'Username already taken' });
      }
    } else if (prisma) {
      const existingByEmail = await prisma.user.findUnique({ where: { email } });
      if (existingByEmail) return res.status(400).json({ message: 'User already exists' });
      if (normUsername) {
        const existingByUsername = await prisma.user.findUnique({ where: { username: normUsername } });
        if (existingByUsername) return res.status(400).json({ message: 'Username already taken' });
      }
    } else if (db.users.find(u => u.email === email)) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const baseName = name || email.split('@')[0];
    const baseUsername = (username || email.split('@')[0] || '').trim().replace(/^@/, '').replace(/\s/g, '') || email.split('@')[0];

    let user;
    if (usersCol) {
      const id = crypto.randomUUID();
      user = {
        id,
        email,
        password: hashedPassword,
        name: baseName,
        username: baseUsername,
        full_name: baseName,
        avatar: null,
        bio: null,
        role: 'user',
        verified: false,
        created_at: new Date().toISOString(),
      };
      await usersCol.insertOne(user);
      if (!db.users.find(u => u.email === email)) db.users.push({ ...user });
    } else if (prisma) {
      try {
        user = await prisma.user.create({
          data: {
            email,
            password: hashedPassword,
            name: baseName,
            username: baseUsername,
            full_name: baseName,
            bio: '',
            avatar: '',
            role: 'user',
            verified: false,
          },
        });
      } catch (prismaErr) {
        if (prismaErr?.code === 'P2002') {
          const target = prismaErr?.meta?.target;
          const msg = Array.isArray(target) && target.includes('username')
            ? 'Username already taken'
            : 'Email or username already in use';
          return res.status(400).json({ message: msg });
        }
        throw prismaErr;
      }
    } else {
      user = {
        id: Date.now().toString(),
        email,
        password: hashedPassword,
        name: baseName,
        username: baseUsername,
        full_name: baseName,
        bio: '',
        avatar: '',
        created_at: new Date().toISOString(),
      };
    }

    // Mirror into in-memory db for features still using it
    if (!db.users.find(u => u.email === user.email)) {
      db.users.push({ ...user });
    }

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

    let user;
    const usersCol = await mongo.getCollection('users');
    if (usersCol) {
      user = await usersCol.findOne({ email });
    } else if (prisma) {
      user = await prisma.user.findUnique({ where: { email } });
    } else {
      user = db.users.find(u => u.email === email);
    }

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

// Update current user profile (avatar, name, bio, etc.). All authenticated accounts can change/add profile pics.
const ALLOWED_PROFILE_FIELDS = ['avatar', 'name', 'username', 'bio', 'location', 'website', 'coverPhoto'];
const PRISMA_PROFILE_FIELDS = ['avatar', 'name', 'username', 'bio']; // subset that exists on Prisma User model
app.patch('/api/auth/me', authMiddleware, async (req, res) => {
  try {
    const updates = {};
    for (const key of ALLOWED_PROFILE_FIELDS) {
      if (req.body[key] !== undefined) updates[key] = req.body[key];
    }
    if (Object.keys(updates).length === 0) {
      const { password, ...out } = req.user;
      return res.json(out);
    }
    const userId = req.user.id;

    const usersCol = await mongo.getCollection('users');
    if (usersCol) {
      const result = await usersCol.findOneAndUpdate(
        { id: userId },
        { $set: updates },
        { returnDocument: 'after' }
      );
      const updated = result?.value ?? result;
      if (!updated) return res.status(404).json({ message: 'User not found' });
      const { password, ...out } = updated;
      return res.json(out);
    }
    if (prisma) {
      const prismaUpdates = {};
      for (const key of PRISMA_PROFILE_FIELDS) {
        if (updates[key] !== undefined) prismaUpdates[key] = updates[key];
      }
      if (Object.keys(prismaUpdates).length === 0) {
        const { password, ...out } = req.user;
        return res.json(out);
      }
      const updated = await prisma.user.update({
        where: { id: userId },
        data: prismaUpdates,
      });
      const { password, ...out } = updated;
      return res.json(out);
    }
    const idx = db.users.findIndex((u) => u.id === userId);
    if (idx === -1) return res.status(404).json({ message: 'User not found' });
    db.users[idx] = { ...db.users[idx], ...updates };
    const { password, ...out } = db.users[idx];
    res.json(out);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.get('/api/users', async (req, res) => {
  // Public: list all users (profiles only, no passwords)
  try {
    const usersCol = await mongo.getCollection('users');
    if (usersCol) {
      const users = await usersCol.find({}).toArray();
      const safe = users.map(({ password, ...u }) => u);
      return res.json(safe);
    }
    if (prisma) {
      const users = await prisma.user.findMany();
      const safe = users.map(({ password, ...u }) => u);
      return res.json(safe);
    }
    const users = db.users.map(({ password, ...u }) => u);
    res.json(users);
  } catch (err) {
    console.error('Failed to list users:', err.message);
    const fallback = db.users.map(({ password, ...u }) => u);
    res.json(fallback);
  }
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

app.post('/api/functions/invoke', authMiddleware, (req, res) => {
  const { function: fnName, params = {} } = req.body;

  // Restrict sensitive functions to admins only
  if (fnName === 'exportUsers' && req.user?.role !== 'admin') {
    return res.status(403).json({ message: 'Forbidden' });
  }

  const fns = {
    getRecommendedContent: () => db.posts.slice(0, params.limit || 10),
    processVideoUpload: () => ({ success: true, videoId: Date.now().toString() }),
    analyzePostContent: () => ({ success: true, analysis: { sentiment: 'positive' } }),
    exportUsers: () => {
      // Admin export of core platform data – exclude passwords
      const users = db.users.map(({ password, ...u }) => u);
      const posts = db.posts;
      const stories = db.stories || [];
      const groups = db.groups;
      const jobs = db.jobs;
      const adCampaigns = db.adCampaigns;
      const chessGames = db.chessGames;
      const chessInvites = db.chessInvites;
      const chessMessages = db.chessMessages;

      return {
        meta: {
          exportedAt: new Date().toISOString(),
          counts: {
            users: users.length,
            posts: posts.length,
            stories: stories.length,
            groups: groups.length,
            jobs: jobs.length,
            adCampaigns: adCampaigns.length,
            chessGames: chessGames.length,
            chessInvites: chessInvites.length,
            chessMessages: chessMessages.length,
          },
        },
        users,
        posts,
        stories,
        groups,
        jobs,
        adCampaigns,
        chessGames,
        chessInvites,
        chessMessages,
      };
    },
  };
  if (fns[fnName]) res.json(fns[fnName](params));
  else res.status(404).json({ message: 'Function not found' });
});

// Seed chess games/invites from seed files (if they exist)
function seedChessDataIfFilesExist() {
  try {
    const gamesPath = path.join(__dirname, 'seedChessGames.json');
    if (fs.existsSync(gamesPath) && db.chessGames.length === 0) {
      const seed = JSON.parse(fs.readFileSync(gamesPath, 'utf8'));
      db.chessGames.push(...seed);
      console.log(`✅ Seeded ${seed.length} chess games from seed data`);
    }
    const invitesPath = path.join(__dirname, 'seedChessInvites.json');
    if (fs.existsSync(invitesPath) && db.chessInvites.length === 0) {
      const seed = JSON.parse(fs.readFileSync(invitesPath, 'utf8'));
      db.chessInvites.push(...seed);
      console.log(`✅ Seeded ${seed.length} chess invites from seed data`);
    }
    const messagesPath = path.join(__dirname, 'seedChessMessages.json');
    if (fs.existsSync(messagesPath) && db.chessMessages.length === 0) {
      const seed = JSON.parse(fs.readFileSync(messagesPath, 'utf8'));
      db.chessMessages.push(...seed);
      console.log(`✅ Seeded ${seed.length} chess messages from seed data`);
    }
    const adCampaignsPath = path.join(__dirname, 'seedAdCampaigns.json');
    if (fs.existsSync(adCampaignsPath) && db.adCampaigns.length === 0) {
      const seed = JSON.parse(fs.readFileSync(adCampaignsPath, 'utf8'));
      db.adCampaigns.push(...seed);
      console.log(`✅ Seeded ${seed.length} ad campaigns from seed data`);
    }
    const jobListingsPath = path.join(__dirname, 'seedJobListings.json');
    if (fs.existsSync(jobListingsPath) && db.jobs.length === 0) {
      const seed = JSON.parse(fs.readFileSync(jobListingsPath, 'utf8'));
      db.jobs.push(...seed);
      console.log(`✅ Seeded ${seed.length} job listings from seed data`);
    }
    const jobTemplatesPath = path.join(__dirname, 'seedJobTemplates.json');
    if (fs.existsSync(jobTemplatesPath) && db.jobTemplates.length === 0) {
      const seed = JSON.parse(fs.readFileSync(jobTemplatesPath, 'utf8'));
      db.jobTemplates.push(...seed);
      console.log(`✅ Seeded ${seed.length} job templates from seed data`);
    }
    const jobPostingDraftsPath = path.join(__dirname, 'seedJobPostingDrafts.json');
    if (fs.existsSync(jobPostingDraftsPath) && db.jobPostingDrafts.length === 0) {
      const seed = JSON.parse(fs.readFileSync(jobPostingDraftsPath, 'utf8'));
      db.jobPostingDrafts.push(...seed);
      console.log(`✅ Seeded ${seed.length} job posting drafts from seed data`);
    }
    const groupsPath = path.join(__dirname, 'seedGroups.json');
    if (fs.existsSync(groupsPath) && db.groups.length === 0) {
      const seed = JSON.parse(fs.readFileSync(groupsPath, 'utf8'));
      db.groups.push(...seed);
      console.log(`✅ Seeded ${seed.length} groups from seed data`);
    }
  } catch (_) {}
}

// Seed users from KLIQ365 community (on startup, if db is empty)
const DEFAULT_SEED_PASSWORD = 'Kliq365!';
async function seedUsersIfEmpty() {
  const usersCol = await mongo.getCollection('users');
  if (usersCol) {
    const count = await usersCol.countDocuments().catch(() => 0);
    if (count > 0) return;
  } else if (prisma) {
    const count = await prisma.user.count().catch(() => 0);
    if (count > 0) return;
  } else if (db.users.length > 0) {
    return;
  }
  try {
    const seedPath = path.join(__dirname, 'seedUsers.json');
    if (!fs.existsSync(seedPath)) return;
    const seed = JSON.parse(fs.readFileSync(seedPath, 'utf8'));
    const hashed = await bcrypt.hash(DEFAULT_SEED_PASSWORD, 10);
    for (const u of seed) {
      const email = u.email || `${u.username}@kliq365.local`;
      const baseUser = {
        id: u.id,
        email,
        password: hashed,
        name: u.displayName || u.name,
        username: u.username,
        full_name: u.displayName || u.name,
        avatar: u.avatar || '',
        role: u.role || 'user',
        verified: !!u.verified,
        created_at: new Date().toISOString(),
      };

      if (usersCol) {
        const exists = await usersCol.findOne({ email });
        if (!exists) await usersCol.insertOne(baseUser);
      } else if (prisma) {
        await prisma.user.upsert({
          where: { email },
          create: {
            email: baseUser.email,
            password: baseUser.password,
            name: baseUser.name,
            username: baseUser.username,
            full_name: baseUser.full_name,
            avatar: baseUser.avatar,
            role: baseUser.role,
            verified: baseUser.verified,
          },
          update: {},
        });
      }

      if (!db.users.some((x) => x.email === email || x.id === u.id)) {
        db.users.push(baseUser);
      }
    }
    const total = usersCol ? await usersCol.countDocuments() : db.users.length;
    console.log(`✅ Seeded ${total} users from KLIQ365 community (default password: ${DEFAULT_SEED_PASSWORD})`);
  } catch (err) {
    console.error('Seed failed:', err.message);
  }
}

(async () => {
  await mongo.connect();
  if (isProduction && !process.env.MONGODB_URI) {
    console.warn('⚠️ Production without MONGODB_URI: using in-memory user store. Data will not persist across restarts.');
  }
  await seedUsersIfEmpty();
  seedChessDataIfFilesExist();
  app.listen(PORT, () => {
    console.log(`🚀 KLIQ365 backend running on http://localhost:${PORT} (NODE_ENV=${process.env.NODE_ENV || 'development'})`);
    console.log(`📁 Uploads: ${uploadsDir}`);
    console.log(`👥 Users: ${db.users.length}`);
  });
})();
