# Kliq365 PeerTube Integration Platform

**Proprietary Software - Copyright © 2026 Kliq365.com**  
**All Rights Reserved**

## 🎬 Overview

The Kliq365 PeerTube Integration Platform is a complete, production-ready video streaming solution built exclusively for Kliq365.com. This proprietary system provides seamless integration with PeerTube instances, featuring advanced analytics, caching, security, and a modern user interface.

## ⚠️ License & Usage

This software is proprietary and confidential. Unauthorized copying, distribution, modification, or use is strictly prohibited. This software is licensed exclusively for use by Kliq365.com.

## ✨ Features

### Core Features
- ✅ **Complete PeerTube API Integration** - Full support for videos, channels, playlists, and comments
- ✅ **Advanced Authentication** - OAuth2 with automatic token refresh and security measures
- ✅ **High-Performance Caching** - Intelligent caching system with configurable TTLs
- ✅ **Analytics & Insights** - Comprehensive tracking of views, engagement, and platform metrics
- ✅ **Modern React UI** - Beautiful, responsive interface with Kliq365 branding
- ✅ **RESTful API** - Clean, documented API endpoints
- ✅ **Security First** - Rate limiting, CORS, Helmet, input sanitization
- ✅ **Production Ready** - Logging, error handling, health checks

### Advanced Features
- 🔒 Automatic account lockout after failed login attempts
- 📊 Real-time analytics dashboard
- 🚀 Request/response caching for optimal performance
- 🎨 Fully customizable Kliq365 branding
- 📱 Responsive design for all devices
- 🔍 Advanced video search and filtering
- 📈 Trending videos algorithm
- 💬 Comments system integration
- 👍 Like/dislike functionality
- 🎯 Video recommendations

## 📋 Prerequisites

Before installation, ensure you have:

- **Node.js** 16.0.0 or higher
- **npm** 8.0.0 or higher
- **PeerTube Instance** (self-hosted or public)
- **PeerTube Account** with API access
- **MongoDB** (optional, for extended features)

## 🚀 Installation

### Step 1: Install Dependencies

```bash
npm install
```

### Step 2: Configure Environment

```bash
# Copy the example environment file
cp .env.kliq365.example .env

# Edit the .env file with your configuration
nano .env
```

**Required Configuration:**
```env
KLIQ365_PEERTUBE_URL=https://your-peertube-instance.com
KLIQ365_PEERTUBE_USERNAME=your_username
KLIQ365_PEERTUBE_PASSWORD=your_password
KLIQ365_API_PORT=3000
KLIQ365_API_BASE_URL=https://api.kliq365.com
```

### Step 3: Start the Server

**Development Mode:**
```bash
npm run dev
```

**Production Mode:**
```bash
npm start
```

The server will start at `http://localhost:3000`

## 📚 Project Structure

```
kliq365-peertube-integration/
├── kliq365-server.js          # Main API server
├── kliq365-auth.js            # Authentication module
├── kliq365-cache.js           # Caching system
├── kliq365-analytics.js       # Analytics tracking
├── kliq365-config.js          # Configuration management
├── Kliq365PeerTube.jsx        # React component
├── Kliq365PeerTube.css        # Styles
├── kliq365-package.json       # Dependencies
├── .env.kliq365.example       # Environment template
└── README-KLIQ365.md         # This file
```

## 🔌 API Documentation

### Base URL
```
http://localhost:3000/api
```

### Public Endpoints

#### System Health
```http
GET /health
```
Returns server status and authentication state.

#### Get Videos
```http
GET /api/videos?page=1&count=12&sort=-publishedAt
```
Query Parameters:
- `page` - Page number (default: 1)
- `count` - Results per page (default: 12, max: 50)
- `sort` - Sort order (default: -publishedAt)
- `categoryOneOf` - Filter by category
- `languageOneOf` - Filter by language

#### Get Single Video
```http
GET /api/videos/:uuid
```
Returns detailed information about a specific video.

#### Search Videos
```http
GET /api/videos/search?query=tutorial
```
Query Parameters:
- `query` - Search term (required)
- `page` - Page number
- `count` - Results per page

#### Get Trending Videos
```http
GET /api/videos/trending
```

#### Get Categories
```http
GET /api/categories
```

#### Get Video Comments
```http
GET /api/videos/:uuid/comments
```

### Authenticated Endpoints

These endpoints require authentication via the Kliq365 system.

#### Get User Channels
```http
GET /api/user/channels
```

#### Get User Profile
```http
GET /api/user/profile
```

#### Post Comment
```http
POST /api/videos/:uuid/comments
Content-Type: application/json

{
  "text": "Great video!"
}
```

#### Get Video Analytics
```http
GET /api/analytics/videos/:uuid
```

#### Get Platform Analytics
```http
GET /api/analytics/platform
```

## 💻 Frontend Integration

### React Component Usage

```jsx
import React from 'react';
import Kliq365PeerTube from './Kliq365PeerTube';
import './Kliq365PeerTube.css';

function App() {
  return (
    <div className="App">
      <Kliq365PeerTube 
        apiUrl="http://localhost:3000"
        instanceUrl="https://your-peertube-instance.com"
        enableAnalytics={true}
        theme="kliq365"
      />
    </div>
  );
}

export default App;
```

### Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `apiUrl` | string | `http://localhost:3000` | Kliq365 API base URL |
| `instanceUrl` | string | Required | PeerTube instance URL |
| `enableAnalytics` | boolean | `true` | Enable analytics tracking |
| `theme` | string | `kliq365` | Theme name |

## 🎨 Customization

### Branding

Edit `kliq365-config.js`:

```javascript
branding: {
  primaryColor: '#f1680d',
  secondaryColor: '#d15a0a',
  accentColor: '#ff8c42',
  logoUrl: '/assets/kliq365-logo.png',
  faviconUrl: '/assets/kliq365-favicon.ico'
}
```

### Features

Enable/disable features in `kliq365-config.js`:

```javascript
features: {
  enableComments: true,
  enableLikes: true,
  enableSharing: true,
  enablePlaylists: true,
  enableDownload: false,
  enableAnalytics: true
}
```

## 📊 Analytics

The platform includes comprehensive analytics:

- **Video Views** - Track individual video performance
- **User Engagement** - Monitor watch time and completion rates
- **Platform Stats** - Overall system metrics
- **Real-time Events** - Live tracking of user actions

### Accessing Analytics

```javascript
// Get video statistics
GET /api/analytics/videos/:uuid

// Get platform statistics
GET /api/analytics/platform
```

## 🔒 Security Features

### Authentication
- OAuth2 token-based authentication
- Automatic token refresh
- Session management
- Account lockout after failed attempts

### API Security
- Rate limiting (100 requests per 15 minutes)
- CORS protection
- Helmet security headers
- Input sanitization
- CSRF protection

### Best Practices
1. Never commit `.env` files
2. Use strong passwords
3. Enable HTTPS in production
4. Rotate API keys regularly
5. Monitor authentication logs

## 🐛 Troubleshooting

### Common Issues

#### "Authentication failed"
- Verify PeerTube credentials in `.env`
- Check if PeerTube account is active
- Ensure instance URL is correct

#### "ECONNREFUSED" errors
- Verify PeerTube instance is running
- Check network connectivity
- Verify firewall settings

#### Videos not loading
- Check PeerTube instance accessibility
- Verify video privacy settings
- Clear cache: `DELETE /api/cache/clear`

#### High memory usage
- Reduce cache TTL values
- Limit page size
- Clear old analytics data

### Debug Mode

Enable detailed logging:

```bash
KLIQ365_LOG_LEVEL=debug npm run dev
```

## 📈 Performance Optimization

### Caching Strategy
- Videos: 5 minutes
- Categories: 1 hour
- Comments: 3 minutes

### Tips
1. Use CDN for static assets
2. Enable compression (already configured)
3. Implement pagination
4. Use database for extended analytics
5. Monitor server metrics

## 🔄 Updates & Maintenance

### Updating Dependencies
```bash
npm update
```

### Backup Configuration
```bash
# Backup your .env file
cp .env .env.backup

# Export analytics data
GET /api/analytics/export
```

### Log Management
Logs are stored in `./logs/kliq365-peertube.log`

Rotate logs weekly to prevent disk space issues.

## 📞 Support

For technical support:
- **Email:** support@kliq365.com
- **Website:** https://kliq365.com
- **Emergency:** Contact Kliq365 technical team

## 📄 License

**Proprietary Software License**

Copyright © 2026 Kliq365.com. All Rights Reserved.

This software and associated documentation files are the proprietary property of Kliq365.com. No part of this software may be reproduced, distributed, or transmitted in any form or by any means without the prior written permission of Kliq365.com.

Unauthorized use, copying, modification, or distribution is strictly prohibited and may result in severe civil and criminal penalties.

## 🎯 Roadmap

Future enhancements planned:
- Live streaming support
- Advanced video editor integration
- AI-powered recommendations
- Multi-language support
- Mobile app integration
- Advanced monetization features

---

**Built with ❤️ by Kliq365.com**

For more information, visit [kliq365.com](https://kliq365.com)
