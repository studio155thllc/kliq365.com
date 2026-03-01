# 🎉 KLIQ365 - STANDALONE VERSION (No vendor lock‑in!)

## ✅ What Changed?

All legacy vendor dependencies and integrations have been removed. Your platform is now **100% standalone** and can run with any backend you choose.

## 🚀 Quick Start (2 Options)

### Option 1: Use the Built-in Backend (Easiest)

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Start the backend server**:
   ```bash
   npm run backend
   ```
   This starts on http://localhost:3001

3. **In another terminal, start the frontend**:
   ```bash
   npm run dev
   ```
   This starts on http://localhost:5173

4. **Open your browser**:
   Visit http://localhost:5173

### Option 2: Use Your Own Backend

1. **Install frontend dependencies**:
   ```bash
   npm install
   ```

2. **Configure your API URL** in `.env.local`:
   ```env
   VITE_API_URL=https://your-backend.com/api
   ```

3. **Start frontend**:
   ```bash
   npm run dev
   ```

## 📁 What's Included

### Frontend (React + Vite)
- ✅ All 90+ pages and features
- ✅ Complete UI components
- ✅ No external vendor dependencies
- ✅ Works with any backend

### Backend (Express.js)
- ✅ Simple REST API
- ✅ JWT authentication
- ✅ File uploads
- ✅ CRUD operations for all entities
- ✅ In-memory database (easily replaceable)

## 🔧 Backend Details

### Current Setup
The included backend (`backend/server.js`) is a simple Express server with:
- **Authentication**: JWT-based login/register
- **Database**: In-memory (resets on restart)
- **File Storage**: Local disk storage
- **API**: RESTful endpoints

### Available Endpoints

#### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user

#### Generic CRUD (works for all entities)
- `GET /api/:entity` - List/filter items
- `POST /api/:entity` - Create new item
- `GET /api/:entity/:id` - Get specific item
- `PUT /api/:entity/:id` - Update item
- `DELETE /api/:entity/:id` - Delete item

Entities: `post`, `comment`, `notification`, `savedpost`, `message`, `group`, `event`, `job`, `listing`, `stream`, `reaction`, `follow`, `chessgame`

#### File Upload
- `POST /api/upload` - Upload files

#### Cloud Functions
- `POST /api/functions/invoke` - Call backend functions

## 🔄 Replacing the Backend

You can easily replace the built-in backend with:

### Option A: Firebase
```javascript
// Update src/api/standaloneClient.js
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, collection, getDocs } from 'firebase/firestore';

// Configure Firebase
const firebaseConfig = { /* your config */ };
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Update the API methods to use Firebase
```

### Option B: Supabase
```javascript
// Update src/api/standaloneClient.js
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  'YOUR_SUPABASE_URL',
  'YOUR_SUPABASE_KEY'
);

// Update the API methods to use Supabase
```

### Option C: Your Own API
Just update `VITE_API_URL` in `.env.local` to point to your backend!

## 🗄️ Database Migration

The in-memory database is for development only. For production, replace it with:

### MongoDB Example
```javascript
const mongoose = require('mongoose');

// Connect to MongoDB
mongoose.connect('mongodb://localhost/kliq365');

// Create schemas
const UserSchema = new mongoose.Schema({
  email: String,
  password: String,
  name: String,
  // ... other fields
});

const User = mongoose.model('User', UserSchema);
```

### PostgreSQL Example
```javascript
const { Pool } = require('pg');

const pool = new Pool({
  user: 'your_user',
  host: 'localhost',
  database: 'kliq365',
  password: 'your_password',
  port: 5432,
});
```

### MySQL Example
```javascript
const mysql = require('mysql2');

const connection = mysql.createConnection({
  host: 'localhost',
  user: 'your_user',
  password: 'your_password',
  database: 'kliq365'
});
```

## 📤 File Storage Options

Currently using local disk. For production:

### AWS S3
```javascript
const AWS = require('aws-sdk');
const s3 = new AWS.S3({
  accessKeyId: process.env.AWS_ACCESS_KEY,
  secretAccessKey: process.env.AWS_SECRET_KEY
});
```

### Cloudinary
```javascript
const cloudinary = require('cloudinary').v2;

cloudinary.config({
  cloud_name: 'your_cloud',
  api_key: 'your_key',
  api_secret: 'your_secret'
});
```

## 🌐 Deployment

### Deploy Frontend

#### Vercel (Recommended)
```bash
npm install -g vercel
vercel
```

#### Netlify
```bash
npm install -g netlify-cli
npm run build
netlify deploy --prod --dir=dist
```

### Deploy Backend

#### Heroku
```bash
heroku create kliq365-api
git push heroku main
```

#### Railway
```bash
railway up
```

#### Your Own Server
```bash
npm run build
# Copy backend/ folder to server
# Run: node backend/server.js
```

## 🔐 Environment Variables

### Frontend (.env.local)
```env
VITE_API_URL=http://localhost:3001/api
```

### Backend
```env
PORT=3001
JWT_SECRET=your-secret-key-here
DATABASE_URL=your-database-url
AWS_ACCESS_KEY=your-aws-key
AWS_SECRET_KEY=your-aws-secret
```

## 📊 Features Status

All features work exactly the same, just without the previous vendor platform:

✅ Social Feed & Posts
✅ Live Streaming  
✅ Messages & Chat
✅ Groups & Events
✅ Marketplace & Jobs
✅ Gaming (Chess, Poker, etc.)
✅ AI Tools
✅ Influencer CRM
✅ Video/Reels
✅ File Uploads
✅ Authentication

## 🛠️ Customization

### Change API Client
Edit `src/api/standaloneClient.js` to customize how the frontend talks to your backend.

### Add Features
1. Add frontend pages in `src/pages/`
2. Add backend routes in `backend/server.js`
3. Update `src/api/standaloneClient.js` if needed

### Modify Database
Replace the in-memory `db` object in `backend/server.js` with real database calls.

## 🐛 Troubleshooting

### Frontend won't start
```bash
rm -rf node_modules package-lock.json
npm install
npm run dev
```

### Backend won't start
```bash
# Check if port 3001 is in use
lsof -ti:3001
# Kill the process if needed
kill -9 <PID>
```

### API calls failing
1. Check backend is running: http://localhost:3001
2. Check `.env.local` has correct `VITE_API_URL`
3. Check browser console for CORS errors

## 📞 Support

### Frontend Issues
- Check React dev tools
- Check browser console
- Verify API URL in `.env.local`

### Backend Issues
- Check server logs
- Verify database connection
- Check JWT_SECRET is set

## 🎯 Next Steps

1. ✅ Run the app locally
2. ✅ Replace in-memory DB with real database
3. ✅ Set up file storage (S3, Cloudinary)
4. ✅ Configure production environment variables
5. ✅ Deploy frontend and backend
6. ✅ Set up SSL certificates
7. ✅ Configure domain name

## 🎉 You're Free!

No more external platform dependencies or vendor lock-in. You have complete control over:
- ✅ Your backend
- ✅ Your database
- ✅ Your file storage
- ✅ Your deployment
- ✅ Your costs

Build, customize, and deploy however you want! 🚀
