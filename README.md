# Kliq365 - The World's Most Advanced Social Platform

**Host:** [Vercel](https://vercel.com) · **Domain:** [kliq365.com](https://kliq365.com) (GoDaddy)

This project runs on **Vercel** with no external vendor dependency. Edit the code locally; push to `main` or run `npm run deploy` to publish. See **Publish your changes** below.

## 🚀 Overview

Kliq365 Enhanced is a cutting-edge social media platform that combines the best features from Instagram, TikTok, Facebook, Snapchat, and Bigo Live into one stunning, unified experience. Built with modern web technologies, it offers superior UI/UX that surpasses all existing social platforms.

## ✨ Features

### Core Features
- **Unified Social Experience**: Combine photos, videos, stories, live streaming, and messaging in one platform
- **Real-time Sync**: Seamless synchronization between desktop and mobile apps
- **Advanced UI/UX**: Modern, polished interface with smooth animations and transitions
- **Dark/Light Mode**: Beautiful themes that adapt to your preference
- **Live Streaming**: HD live streaming with real-time viewer counts and gifts
- **Stories**: Instagram-style stories with live indicators
- **Reels**: TikTok-style short-form video content
- **Marketplace**: Buy and sell products within the platform
- **Gaming Hub**: Play games with friends
- **AI Features**: Advanced AI tools for content creation

### Enhanced Features
- **Framer Motion Animations**: Smooth, professional animations throughout
- **Responsive Design**: Perfect experience on desktop, tablet, and mobile
- **Real-time Notifications**: Instant updates on likes, comments, follows
- **Advanced Search**: Powerful search with trending topics
- **Creator Tools**: Analytics, monetization, and content management
- **Premium Features**: Exclusive badges, features, and customization

## 🛠️ Tech Stack

- **Vite**: Default dev and production build (reliable deploy to Vercel)
- **React 18**: Modern React with hooks
- **Tailwind CSS**: Utility-first CSS framework
- **Framer Motion**: Production-ready motion library
- **Zustand**: Lightweight state management with persistence
- **Lucide React**: Beautiful icon library
- **Next.js 14** (optional): `npm run dev:next` / `npm run build:next`; use Vite for Capacitor mobile

## 📦 Installation & local development

**Prerequisites:** Node.js 18+ (LTS 20 recommended), npm

1. **Clone the repository**
   ```bash
   git clone https://github.com/studio155thllc/kliq365.com.git
   cd kliq365.com
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Run the app locally**
   ```bash
   npm run dev
   ```
   This starts both backend API and frontend web app for a fully functional local stack.
   Open [http://localhost:3000](http://localhost:3000). No `.env` or external config required for local run.
   Frontend-only mode remains available with `npm run dev:web`.

4. **Build for production**
   ```bash
   npm run build
   ```
   Builds with Vite into `dist/`; deploy to Vercel with `npm run deploy` or push to `main`.

## 🌐 Publish your changes

- **Via Git:** Push to the `main` branch. If GitHub Actions is set up with Vercel secrets (`VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`), the site deploys automatically.
- **Via CLI:** Run `npm run deploy` (or `vercel --prod`) after linking the project to Vercel.
- **Domain:** Point your GoDaddy DNS for kliq365.com to Vercel (see `DOMAIN_SETUP.md`).

## 🎨 Design Philosophy

Kliq365 Enhanced was designed to be visually superior to all existing social platforms:

1. **Modern Aesthetics**: Clean, minimalist design with vibrant gradients
2. **Smooth Animations**: Every interaction feels polished and responsive
3. **Intuitive Navigation**: Easy-to-use interface that feels natural
4. **Performance**: Optimized for speed and smooth scrolling
5. **Accessibility**: Built with accessibility in mind

## 📱 Desktop & Mobile Sync

The platform features real-time synchronization between desktop and mobile versions:

- **Shared State**: Posts, likes, comments sync instantly
- **Cross-Platform**: Start on desktop, continue on mobile seamlessly
- **Offline Support**: Works offline with sync when connection restored
- **Real-time Updates**: Changes reflect immediately across all devices

## 🎯 Key Improvements Over Competitors

### vs Instagram
- ✅ Better video support
- ✅ Live streaming with gifts
- ✅ Marketplace integration
- ✅ Gaming features

### vs TikTok
- ✅ Better photo support
- ✅ Stories feature
- ✅ Messaging integration
- ✅ Desktop experience

### vs Facebook
- ✅ Modern, clean interface
- ✅ Better mobile experience
- ✅ Advanced creator tools
- ✅ No clutter

### vs Snapchat
- ✅ Better content discovery
- ✅ Desktop support
- ✅ Advanced features
- ✅ Professional tools

### vs Bigo Live
- ✅ Better content variety
- ✅ Social features
- ✅ Marketplace
- ✅ Gaming integration

## 🚀 Getting Started

1. **View Desktop Version**: Open in a browser window wider than 1024px
2. **View Mobile Version**: Resize browser to mobile width or use mobile device
3. **Explore Features**: 
   - Create posts
   - View stories
   - Watch live streams
   - Browse trending topics
   - Connect with friends

## 📂 Project Structure

```
Kliq365-Enhanced/
├── app/                      # Next.js App Router (optional; use dev:next / build:next)
├── mobile/
│   ├── KLIQ365-iOS/          # Native iOS app (Swift/SwiftUI)
│   ├── kliq365-android/      # Native Android app (Kotlin/Compose)
│   └── README.md
├── web-next/                 # Standalone Next.js experiment (optional)
├── public/
│   ├── kliq365_logo.png
│   └── favicon.png
├── src/
│   ├── components/
│   │   ├── DesktopApp.jsx
│   │   └── MobileApp.jsx
│   ├── store/
│   │   └── syncStore.js
│   ├── App.jsx
│   ├── main.jsx              # Vite entry (used by dev:vite / build:vite)
│   └── index.css
├── index.html                # Vite HTML (for mobile/Capacitor builds)
├── package.json
├── next.config.mjs
├── vite.config.js
├── tailwind.config.js
└── README.md
```

## 🎨 Customization

### Colors
Edit `tailwind.config.js` to customize the color scheme:
```javascript
colors: {
  kliq: {
    primary: '#6366f1',
    secondary: '#8b5cf6',
    // ... more colors
  }
}
```

### Themes
Toggle between dark and light mode using the theme switcher in the header.

## 🔮 Future Enhancements

- [ ] Backend API integration
- [ ] Real-time messaging with WebSockets
- [ ] Video upload and processing
- [ ] Advanced AI features
- [ ] Payment integration
- [ ] Push notifications
- [ ] Progressive Web App (PWA) support

## 📚 Documentation

- **[Getting started (full setup)](docs/GETTING_STARTED.md)** — Local dev, env vars, deploy frontend (Vercel) and backend (Railway/Render), MongoDB Atlas, and troubleshooting. **Start here if you want “all” in one place.**
- **[PMF evolution plan](docs/PMF_EVOLUTION_PLAN.md)** — PMF-first strategy with ICP, activation/retention metrics, and 30/60/90 execution loops.
- **[MVP Production checklist](docs/MVP_PRODUCTION.md)** — Short production checklist and quick reference.
- **[MongoDB Atlas setup](docs/MONGODB_ATLAS_SETUP.md)** — Step-by-step Atlas setup for persistent user storage.
- **[KLIQ365 Mobile App Development Framework](docs/KLIQ365_MOBILE_APP_FRAMEWORK.md)** — Blueprint for native iOS (Swift/SwiftUI) and Android (Kotlin/Jetpack Compose) apps: MVVM + Clean Architecture, networking, local DB, repositories, ViewModels, WebSocket, push notifications, testing, and deployment.
- **[mobile/](mobile/README.md)** — Built native projects: open `mobile/KLIQ365-iOS` in Xcode or `mobile/kliq365-android` in Android Studio to run the framework implementation.
- **Vite (default)** — `npm run dev` / `npm run build` use Vite for reliable deploy. **Next.js** (optional): `npm run dev:next` / `npm run build:next`. Mobile: `npm run build:vite` for Capacitor.
- **[Compliance Implementation Guide](docs/COMPLIANCE_IMPLEMENTATION_GUIDE.md)** — Policy pages and compliance integration.
- **[Compliance Zip Integration](docs/COMPLIANCE_ZIP_INTEGRATION.md)** — Summary of zip-based compliance assets vs. current implementation.
- **[Compliance Implementation Guide](docs/COMPLIANCE_IMPLEMENTATION_GUIDE.md)** — Policy pages and compliance integration.

## 📄 License

MIT License

## 🙏 Acknowledgments

Built with inspiration from:
- Igram's clean design
- Tik video-first approach
- Face's social features
- Snap stories
- B Live's streaming capabilities

---

**Made with ❤️ for the future of social media**
