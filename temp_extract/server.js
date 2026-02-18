// Simple Express Backend - Replaces Base44
// This is a basic implementation. You can replace this with Firebase, Supabase, or your own backend

const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-this-in-production';

// Middleware
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads'));

// Configure file upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});
const upload = multer({ storage });

// In-memory database (replace with real database: MongoDB, PostgreSQL, etc.)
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
};

// Auth middleware
const authMiddleware = (req, res, next) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  
  if (!token) {
    return res.status(401).json({ message: 'No token provided' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.userId = decoded.userId;
    req.user = db.users.find(u => u.id === decoded.userId);
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid token' });
  }
};

// ============================================
// AUTH ROUTES
// ============================================

app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password, name, username } = req.body;
    
    // Check if user exists
    if (db.users.find(u => u.email === email)) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = {
      id: Date.now().toString(),
      email,
      password: hashedPassword,
      name: name || email.split('@')[0],
      username: username || email.split('@')[0],
      bio: '',
      avatar: '',
      created_at: new Date().toISOString(),
    };

    db.users.push(user);

    // Generate token
    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '30d' });

    // Return user without password
    const { password: _, ...userWithoutPassword } = user;
    res.json({ token, user: userWithoutPassword });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = db.users.find(u => u.email === email);
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '30d' });

    const { password: _, ...userWithoutPassword } = user;
    res.json({ token, user: userWithoutPassword });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

app.get('/api/auth/me', authMiddleware, (req, res) => {
  const { password, ...userWithoutPassword } = req.user;
  res.json(userWithoutPassword);
});

// ============================================
// GENERIC CRUD ROUTES (works for all entities)
// ============================================

// Generic list/filter
app.get('/api/:entity', authMiddleware, (req, res) => {
  const { entity } = req.params;
  const collection = db[entity + 's'] || [];
  
  // Apply filters from query params
  let filtered = collection;
  Object.keys(req.query).forEach(key => {
    filtered = filtered.filter(item => item[key] == req.query[key]);
  });

  res.json(filtered);
});

// Generic create
app.post('/api/:entity', authMiddleware, (req, res) => {
  const { entity } = req.params;
  const collection = db[entity + 's'];
  
  if (!collection) {
    return res.status(404).json({ message: 'Entity not found' });
  }

  const item = {
    id: Date.now().toString(),
    ...req.body,
    created_at: new Date().toISOString(),
    author_email: req.user.email,
  };

  collection.push(item);
  res.json(item);
});

// Generic get by ID
app.get('/api/:entity/:id', authMiddleware, (req, res) => {
  const { entity, id } = req.params;
  const collection = db[entity + 's'] || [];
  const item = collection.find(i => i.id === id);
  
  if (!item) {
    return res.status(404).json({ message: 'Not found' });
  }

  res.json(item);
});

// Generic update
app.put('/api/:entity/:id', authMiddleware, (req, res) => {
  const { entity, id } = req.params;
  const collection = db[entity + 's'];
  
  if (!collection) {
    return res.status(404).json({ message: 'Entity not found' });
  }

  const index = collection.findIndex(i => i.id === id);
  if (index === -1) {
    return res.status(404).json({ message: 'Not found' });
  }

  collection[index] = { ...collection[index], ...req.body };
  res.json(collection[index]);
});

// Generic delete
app.delete('/api/:entity/:id', authMiddleware, (req, res) => {
  const { entity, id } = req.params;
  const collection = db[entity + 's'];
  
  if (!collection) {
    return res.status(404).json({ message: 'Entity not found' });
  }

  const index = collection.findIndex(i => i.id === id);
  if (index === -1) {
    return res.status(404).json({ message: 'Not found' });
  }

  collection.splice(index, 1);
  res.json({ success: true });
});

// ============================================
// FILE UPLOAD
// ============================================

app.post('/api/upload', authMiddleware, upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'No file uploaded' });
  }

  const fileUrl = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
  res.json({ url: fileUrl });
});

// ============================================
// CLOUD FUNCTIONS
// ============================================

app.post('/api/functions/invoke', authMiddleware, (req, res) => {
  const { function: functionName, params } = req.body;

  // Mock function implementations
  const functions = {
    getRecommendedContent: (params) => {
      const limit = params.limit || 10;
      return db.posts.slice(0, limit);
    },
    processVideoUpload: (params) => {
      return { success: true, videoId: Date.now().toString() };
    },
    analyzePostContent: (params) => {
      return { success: true, analysis: { sentiment: 'positive' } };
    },
    // Add more function implementations as needed
  };

  if (functions[functionName]) {
    const result = functions[functionName](params);
    res.json(result);
  } else {
    res.status(404).json({ message: 'Function not found' });
  }
});

// ============================================
// START SERVER
// ============================================

app.listen(PORT, () => {
  console.log(`🚀 Backend server running on http://localhost:${PORT}`);
  console.log(`📁 Upload directory: ${path.join(__dirname, 'uploads')}`);
  
  // Create uploads directory if it doesn't exist
  const fs = require('fs');
  if (!fs.existsSync('uploads')) {
    fs.mkdirSync('uploads');
  }
});
