# Quick Start Guide

## Option 1: View Standalone Version (No Installation Required)

Open `showcase.html` directly in your browser to see the enhanced Kliq365 platform.

## Option 2: Full React Application (Requires Node.js)

### Prerequisites
- Node.js 18+ and npm installed
- Git (optional)

### Steps

1. **Install Node.js** (if not installed)
   - Download from: https://nodejs.org/
   - Verify installation: `node --version` and `npm --version`

2. **Install Dependencies**
   ```bash
   cd Kliq365-Enhanced
   npm install
   ```

3. **Start Development Server**
   ```bash
   npm run dev
   ```
   The app will open at `http://localhost:3000`

4. **Build for Production**
   ```bash
   npm run build
   ```
   Output will be in the `dist/` folder

## Features to Explore

### Desktop Version (>1024px width)
- Full sidebar navigation
- Enhanced post cards with animations
- Live streaming section
- Trending topics sidebar
- User suggestions

### Mobile Version (<1024px width)
- Bottom navigation bar
- Mobile-optimized stories
- Full-screen reels
- Touch-optimized interactions

### Key Interactions
- Click stories to view
- Like posts (heart animation)
- Save posts (bookmark)
- Toggle dark/light mode
- View fullscreen images
- Navigate between tabs

## Troubleshooting

### npm not found
- Install Node.js from https://nodejs.org/
- Restart terminal after installation

### Port already in use
- Change port in `vite.config.js`
- Or kill process using port 3000

### Dependencies fail to install
- Clear npm cache: `npm cache clean --force`
- Delete `node_modules` and `package-lock.json`
- Run `npm install` again

## Next Steps

1. Customize colors in `tailwind.config.js`
2. Add your own content/images
3. Integrate with backend API
4. Deploy to hosting service
