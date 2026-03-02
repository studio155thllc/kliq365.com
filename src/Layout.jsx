/**
 * KLIQ365 Layout
 * Use with React Router. Auth is pluggable: ensure UserContext provides
 * { user, loading, logout, redirectToLogin } or pass onLogout / onLoginRedirect as props.
 */
import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { createPageUrl } from './utils';
import {
  Home, Users, FileText, Calendar, MessageCircle,
  Bell, Moon, Sun, Search, Menu, X, Video, ShoppingBag, Gamepad2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import NotificationCenter from './components/notifications/NotificationCenter';
import { HelmetProvider, Helmet } from 'react-helmet-async';
import { AdminEditProvider } from './components/admin/AdminEditMode';
import PushNotificationManager from './components/notifications/PushNotificationManager';
import ChatDropdown from './components/messages/ChatDropdown';
import InstallPrompt from './components/mobile/InstallPrompt';
import { UserProvider, useUser } from './components/UserContext';

// SEO-optimized page titles (15+ characters)
const getPageTitle = (pageName) => {
  const titles = {
    'Home': 'KLIQ365 - Social Media Platform | Connect & Share',
    'Profile': 'My Profile - KLIQ365 Social Network',
    'UserProfile': 'User Profile - KLIQ365 Community',
    'Posts': 'Posts Feed - KLIQ365 Social Platform',
    'Videos': 'Videos & Reels - KLIQ365 Entertainment',
    'Live': 'Live Streams - KLIQ365 Broadcasting',
    'LiveRoom': 'Live Stream Room - KLIQ365',
    'Events': 'Events & Meetups - KLIQ365 Community',
    'Members': 'Members & Friends - KLIQ365 Network',
    'Messages': 'Messages & Chat - KLIQ365 Messenger',
    'Discover': 'Discover Content - KLIQ365 Explore',
    'Groups': 'Groups & Communities - KLIQ365',
    'Gaming': 'Games & Entertainment - KLIQ365',
    'Marketplace': 'Marketplace - Buy & Sell on KLIQ365',
    'Jobs': 'Jobs & Careers - KLIQ365 Professional',
    'Saved': 'Saved Content - KLIQ365 Collections',
    'Birthdays': 'Birthdays & Celebrations - KLIQ365',
    'AIStudio': 'AI Studio - KLIQ365 Content Creator',
    'SyncDevices': 'Sync Devices - KLIQ365 Multi-Device',
    'SocialConnect': 'Connect Social Media - KLIQ365 Integration',
    'Settings': 'Account Settings - KLIQ365 Preferences',
    'Privacy': 'Privacy Policy - KLIQ365 Data Protection',
    'Terms': 'Terms of Service - KLIQ365 Legal',
    'CommunityStandards': 'Community Standards - KLIQ365 Guidelines',
    'HelpCenter': 'Help Center - KLIQ365 Support',
    'AdminPanel': 'Admin Dashboard - KLIQ365 Management',
    'Showcase': 'Platform Showcase - KLIQ365 Features',
    'CreateAccount': 'Create Account - Join KLIQ365 Today'
  };
  return titles[pageName] || `${pageName} - KLIQ365 Social Platform`;
};

function LayoutContent({ children, currentPageName, onLogout, onLoginRedirect }) {
  const { user, loading, logout: ctxLogout, redirectToLogin: ctxRedirectToLogin } = useUser();
  const location = useLocation();
  const contentRef = useRef(null);
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [chatDropdownOpen, setChatDropdownOpen] = useState(false);

  const logout = typeof ctxLogout === 'function' ? ctxLogout : onLogout;
  const redirectToLogin = typeof ctxRedirectToLogin === 'function' ? ctxRedirectToLogin : onLoginRedirect;

  const scrollToTop = () => {
    if (contentRef.current) {
      contentRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY || document.documentElement.scrollTop;
      sessionStorage.setItem(`scroll_${currentPageName}`, scrollY.toString());
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [currentPageName]);

  useEffect(() => {
    const savedPosition = sessionStorage.getItem(`scroll_${currentPageName}`);
    if (savedPosition) {
      const scrollY = parseInt(savedPosition, 10);
      requestAnimationFrame(() => {
        window.scrollTo({ top: scrollY, behavior: 'auto' });
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [currentPageName]);

  useEffect(() => {
    registerServiceWorker();
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleThemeChange = (e) => setDarkMode(e.matches);
    mediaQuery.addEventListener('change', handleThemeChange);
    return () => mediaQuery.removeEventListener('change', handleThemeChange);
  }, []);

  const registerServiceWorker = async () => {
    if ('serviceWorker' in navigator) {
      try {
        await navigator.serviceWorker.register('/sw.js');
        console.log('Service Worker registered');
      } catch (error) {
        console.error('Service Worker registration failed:', error);
      }
    }
  };

  const toggleDarkMode = () => setDarkMode(!darkMode);

  const navItems = [
    { name: 'Feeds', icon: Home, path: 'Home' },
    { name: 'Friends', icon: Users, path: 'Members' },
    { name: 'Posts', icon: FileText, path: 'Posts' },
    { name: 'Events', icon: Calendar, path: 'Events' }
  ];

  const secondaryItems = [
    { name: 'Live', icon: '📹', path: 'Live', gradient: 'from-red-500 to-pink-500' },
    { name: 'Videos', icon: '📹', path: 'Videos', gradient: 'from-red-500 to-pink-500' },
    { name: 'Saved', icon: '🔖', path: 'Saved', gradient: 'from-purple-500 to-indigo-500' }
  ];

  const isProfilePage = currentPageName === 'Profile' || currentPageName === 'UserProfile';

  return (
    <HelmetProvider>
      <Helmet>
        <title>{getPageTitle(currentPageName)}</title>
        <link rel="icon" type="image/png" sizes="48x48" href="/favicon.png" />
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon.png" />
        <link rel="icon" type="image/png" sizes="16x16" href="/favicon.png" />
        <link rel="manifest" href="/manifest.json" />
        <link rel="apple-touch-icon" href="/kliq365_logo.png" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="KLIQ365" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="theme-color" content="#0066FF" />
        <meta name="description" content="KLIQ365 - The #1 Social Media Platform 2026. Connect, share, and explore better than Facebook, Instagram & TikTok combined. Join millions of users worldwide." />
        <meta name="keywords" content="KLIQ365, social media, social network, connect friends, share photos, live streaming, videos, posts, messaging" />
        <meta name="author" content="KLIQ365" />
        <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
        <meta name="googlebot" content="index, follow" />
        <link rel="canonical" href={`https://kliq365.com${location.pathname}`} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={`https://kliq365.com${location.pathname}`} />
        <meta property="og:title" content="KLIQ365 - #1 Social Media Platform 2026" />
        <meta property="og:description" content="Connect, share, and explore better than Facebook, Instagram & TikTok combined. Join KLIQ365 today!" />
        <meta property="og:image" content="https://kliq365.com/kliq365_logo.png" />
        <meta property="og:image:width" content="512" />
        <meta property="og:image:height" content="512" />
        <meta property="og:site_name" content="KLIQ365" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:url" content={`https://kliq365.com${location.pathname}`} />
        <meta name="twitter:title" content="KLIQ365 - #1 Social Media Platform 2026" />
        <meta name="twitter:description" content="Connect, share, and explore better than Facebook, Instagram & TikTok combined. Join KLIQ365 today!" />
        <meta name="twitter:image" content="https://kliq365.com/kliq365_logo.png" />
        <meta name="twitter:site" content="@kliq365" />
        <meta name="yandex-verification" content="b2197896a567534a" />
        <link rel="sitemap" type="application/xml" title="Sitemap" href="https://kliq365.com/sitemap.xml" />
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": ["Organization", "SoftwareApplication"],
                "@id": "https://kliq365.com/#organization",
                "name": "KLIQ365",
                "alternateName": "KLIQ 365",
                "url": "https://kliq365.com/",
                "logo": {
                  "@type": "ImageObject",
                  "url": "https://kliq365.com/kliq365_logo.png",
                  "width": 512,
                  "height": 512
                },
                "description": "KLIQ365 is the #1 all-in-one social media platform combining Instagram, TikTok, Facebook, Snapchat and Bigo Live features.",
                "slogan": "The Social Platform That Does It All",
                "foundingDate": "2025",
                "applicationCategory": "SocialNetworkingApplication",
                "operatingSystem": "Web, iOS, Android",
                "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" },
                "sameAs": [
                  "https://www.instagram.com/kliq365",
                  "https://www.tiktok.com/@kliq365",
                  "https://twitter.com/kliq365"
                ]
              },
              {
                "@type": "WebSite",
                "@id": "https://kliq365.com/#website",
                "name": "KLIQ365",
                "url": "https://kliq365.com/",
                "publisher": { "@id": "https://kliq365.com/#organization" },
                "potentialAction": {
                  "@type": "SearchAction",
                  "target": "https://kliq365.com/discover?q={search_term_string}",
                  "query-input": "required name=search_term_string"
                }
              }
            ]
          })}
        </script>
      </Helmet>
      <TooltipProvider>
        <AdminEditProvider user={user}>
          <div className={darkMode ? 'dark' : ''}>
            <style>{`
              :root { --primary-blue: #0066FF; --hover-blue: #0052CC; --bg-light: #F5F7FA; --border-color: #E5E7EB; }
              .dark { --bg-light: #1A1A1A; --border-color: #333; }
              .scrollbar-thin::-webkit-scrollbar { width: 8px; }
              .scrollbar-thin::-webkit-scrollbar-track { background: transparent; }
              .scrollbar-thin::-webkit-scrollbar-thumb { background: #d1d5db; border-radius: 4px; }
              .dark .scrollbar-thin::-webkit-scrollbar-thumb { background: #4b5563; }
              @media (max-width: 768px) {
                *::-webkit-scrollbar { display: none; }
                * { -ms-overflow-style: none; scrollbar-width: none; }
              }
              body { overscroll-behavior-y: none; }
              button, a, .nav-item { user-select: none; -webkit-user-select: none; -webkit-tap-highlight-color: transparent; }
              @supports (padding: max(0px)) {
                .safe-top { padding-top: max(env(safe-area-inset-top), 0px); }
                .safe-bottom { padding-bottom: max(env(safe-area-inset-bottom), 0px); }
              }
              * { -webkit-overflow-scrolling: touch; }
              .scrollable-area { -webkit-overflow-scrolling: touch; overflow-y: auto; }
            `}</style>
            <div className="min-h-screen bg-[var(--bg-light)] dark:bg-gray-900">
              <header className="bg-white dark:bg-gray-800 border-b border-[var(--border-color)] sticky top-0 z-50 safe-top">
                <div className="px-2 md:px-4 py-1 w-full flex items-center justify-between gap-2 md:gap-4 relative">
                  <div className="flex items-center gap-1 md:gap-2">
                    {currentPageName !== 'Home' && (
                      <button
                        onClick={() => window.history.back()}
                        className="md:hidden p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg nav-item min-w-[44px] min-h-[44px] flex items-center justify-center"
                        aria-label="Go back"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
                      </button>
                    )}
                    <button
                      onClick={() => setSidebarOpen(!sidebarOpen)}
                      className="md:hidden p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg nav-item min-w-[44px] min-h-[44px] flex items-center justify-center"
                      aria-label={sidebarOpen ? 'Close menu' : 'Open menu'}
                    >
                      {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                    </button>
                    <Link to={createPageUrl('Home')} className="flex items-center gap-2">
                      <img src="/kliq365_logo.png" alt="KLIQ365 - #1 Social Media Platform" className="h-10 w-10 object-contain" />
                      <span className="hidden md:block text-sm font-bold text-gray-900 dark:text-white">KLIQ365</span>
                    </Link>
                  </div>
                  <div className="hidden md:flex flex-1 max-w-xl mx-4 items-center gap-2">
                    <div className="relative flex-1 max-w-md">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <Input placeholder="Search KLIQ365" className="bg-gray-100 px-10 text-sm rounded-full flex h-8 w-full border-input shadow-sm dark:bg-gray-700 border-0" />
                    </div>
                    <div className="flex items-center gap-1">
                      <Tooltip><TooltipTrigger asChild><Link to={createPageUrl('Home')}><Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"><Home className="w-5 h-5 text-[var(--primary-blue)]" /></Button></Link></TooltipTrigger><TooltipContent>Home</TooltipContent></Tooltip>
                      <Tooltip><TooltipTrigger asChild><Link to={createPageUrl('Videos')}><Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"><Video className="w-5 h-5 text-gray-600 dark:text-gray-400" /></Button></Link></TooltipTrigger><TooltipContent>Videos</TooltipContent></Tooltip>
                      <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"><ShoppingBag className="w-5 h-5 text-gray-600 dark:text-gray-400" /></Button></TooltipTrigger><TooltipContent>Marketplace</TooltipContent></Tooltip>
                      <Tooltip><TooltipTrigger asChild><Link to={createPageUrl('Gaming')}><Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"><Gamepad2 className="w-5 h-5 text-gray-600 dark:text-gray-400" /></Button></Link></TooltipTrigger><TooltipContent>Gaming</TooltipContent></Tooltip>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button onClick={toggleDarkMode} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center" aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}>
                          {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                        </button>
                      </TooltipTrigger>
                      <TooltipContent>{darkMode ? 'Light Mode' : 'Dark Mode'}</TooltipContent>
                    </Tooltip>
                    {user && <NotificationCenter user={user} />}
                    {user && (
                      <div className="relative">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <button className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center" onClick={() => setChatDropdownOpen(!chatDropdownOpen)} aria-label="Open messages">
                              <MessageCircle className="w-5 h-5" />
                            </button>
                          </TooltipTrigger>
                          <TooltipContent>Messages</TooltipContent>
                        </Tooltip>
                        <ChatDropdown user={user} isOpen={chatDropdownOpen} onClose={() => setChatDropdownOpen(false)} />
                      </div>
                    )}
                    {!loading && user && (
                      <>
                        <Link to={createPageUrl('Profile')} aria-label="Go to profile">
                          {user.profile_photo_url ? (
                            <img src={user.profile_photo_url} alt={user.full_name} className="w-7 h-7 rounded-full object-cover cursor-pointer" />
                          ) : (
                            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white text-sm font-medium cursor-pointer">
                              {user.full_name?.charAt(0).toUpperCase()}
                            </div>
                          )}
                        </Link>
                        <Button onClick={() => typeof logout === 'function' && logout()} variant="outline" className="text-xs px-2 py-1 h-7" aria-label="Log out">Log out</Button>
                      </>
                    )}
                    {loading && <div className="animate-spin w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full" />}
                    {!user && !loading && (
                      <Button
                        onClick={() => typeof redirectToLogin === 'function' && redirectToLogin()}
                        className="bg-[var(--primary-blue)] hover:bg-[var(--hover-blue)] text-white text-xs px-3 py-1 h-7"
                        aria-label="Log in to KLIQ365"
                      >
                        Log in
                      </Button>
                    )}
                  </div>
                </div>
              </header>
              <div className={`w-full mx-auto py-1 md:py-2 ${!isProfilePage ? 'px-2 md:px-4' : ''}`}>
                <div className="flex gap-2 md:gap-4">
                  {!isProfilePage && (
                    <aside className={`${sidebarOpen ? 'fixed inset-0 top-20 z-40 w-64 bg-white dark:bg-gray-800' : 'hidden'} md:static md:block md:w-56 lg:w-64 flex-shrink-0`}>
                      <div className="md:sticky md:top-24 md:h-[calc(100vh-120px)] h-screen overflow-y-auto scrollbar-thin scrollable-area">
                        <div className="space-y-1 pr-2">
                          {user && (
                            <Link to={createPageUrl('Profile')}>
                              <div className="flex items-center gap-3 px-3 py-3 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-all mb-2 border border-gray-200 dark:border-gray-700">
                                {user.profile_photo_url ? <img src={user.profile_photo_url} alt={user.full_name} className="w-10 h-10 rounded-full object-cover flex-shrink-0" /> : <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white font-medium flex-shrink-0">{user.full_name?.charAt(0).toUpperCase()}</div>}
                                <span className="font-semibold text-gray-900 dark:text-white truncate">{(user.display_name && !user.display_name.includes('@')) || (user.full_name && !user.full_name.includes('@')) || user.profile_name || 'User'}</span>
                              </div>
                            </Link>
                          )}
                          {navItems.map((item) => {
                            const Icon = item.icon;
                            const isActive = currentPageName === item.path;
                            return (
                              <Link key={item.path} to={createPageUrl(item.path)} onClick={() => setSidebarOpen(false)}>
                                <div className={`flex items-center gap-3 px-3 py-3 md:py-2 rounded-lg transition-all min-h-12 md:min-h-auto ${isActive ? 'bg-blue-50 dark:bg-blue-900/20 text-[var(--primary-blue)]' : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'}`}>
                                  <div className="w-9 h-9 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center flex-shrink-0"><Icon className="w-5 h-5" /></div>
                                  <span className="font-medium">{item.name}</span>
                                </div>
                              </Link>
                            );
                          })}
                          <Link to={createPageUrl('Discover')}><div className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-all text-gray-700 dark:text-gray-300"><div className="w-9 h-9 rounded-lg bg-gradient-to-br from-yellow-500 to-orange-500 flex items-center justify-center"><span className="text-white text-xl">✨</span></div><span className="font-medium">Discover</span></div></Link>
                          <Link to={createPageUrl('Live')}><div className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-all text-gray-700 dark:text-gray-300"><div className="w-9 h-9 rounded-lg bg-gradient-to-br from-red-500 to-pink-500 flex items-center justify-center"><span className="text-white text-xl">📹</span></div><span className="font-medium">Live</span></div></Link>
                          <Link to={createPageUrl('Videos')}><div className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-all text-gray-700 dark:text-gray-300"><div className="w-9 h-9 rounded-lg bg-gradient-to-br from-red-500 to-pink-500 flex items-center justify-center"><span className="text-white text-xl">📹</span></div><span className="font-medium">Videos</span></div></Link>
                          <Link to={createPageUrl('Saved')}><div className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-all text-gray-700 dark:text-gray-300"><div className="w-9 h-9 rounded-lg bg-gradient-to-br from-purple-500 to-indigo-500 flex items-center justify-center"><span className="text-white text-xl">🔖</span></div><span className="font-medium">Saved</span></div></Link>
                          <Link to={createPageUrl('Groups')}><div className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-all text-gray-700 dark:text-gray-300"><div className="w-9 h-9 rounded-lg bg-gradient-to-br from-green-500 to-teal-500 flex items-center justify-center"><span className="text-white text-xl">👥</span></div><span className="font-medium">Groups</span></div></Link>
                          <Link to={createPageUrl('Gaming')}><div className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-all text-gray-700 dark:text-gray-300"><div className="w-9 h-9 rounded-lg bg-gradient-to-br from-purple-500 to-indigo-500 flex items-center justify-center"><span className="text-white text-xl">🎮</span></div><span className="font-medium">Gaming</span></div></Link>
                          <Link to={createPageUrl('Birthdays')}><div className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-all text-gray-700 dark:text-gray-300"><div className="w-9 h-9 rounded-lg bg-gradient-to-br from-pink-500 to-rose-500 flex items-center justify-center"><span className="text-white text-xl">🎂</span></div><span className="font-medium">Birthdays</span></div></Link>
                          <Link to={createPageUrl('Marketplace')}><div className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-all text-gray-700 dark:text-gray-300 cursor-pointer"><div className="w-9 h-9 rounded-lg bg-gradient-to-br from-orange-500 to-yellow-500 flex items-center justify-center"><span className="text-white text-xl">🛍️</span></div><span className="font-medium">Marketplace</span></div></Link>
                          <Link to={createPageUrl('SyncDevices')}><div className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-all text-gray-700 dark:text-gray-300"><div className="w-9 h-9 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-500 flex items-center justify-center"><span className="text-white text-xl">☁️</span></div><span className="font-medium">Sync & Devices</span></div></Link>
                          <Link to={createPageUrl('Settings')}><div className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-all text-gray-700 dark:text-gray-300"><div className="w-9 h-9 rounded-lg bg-gradient-to-br from-gray-600 to-gray-800 flex items-center justify-center"><span className="text-white text-xl">⚙️</span></div><span className="font-medium">Settings & Privacy</span></div></Link>
                          <div className="border-t border-gray-200 dark:border-gray-700 my-2" />
                          <div className="px-3 py-2"><h3 className="text-gray-500 dark:text-gray-400 text-sm font-semibold">Your Shortcuts</h3><p className="text-xs text-gray-500 dark:text-gray-400 mb-3">Shortcuts provide quick access to what you do most on KLIQ365.</p></div>
                          <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700 px-3 text-xs text-gray-500 dark:text-gray-400 space-y-1">
                            <p><Link to={createPageUrl('Privacy')} className="hover:underline cursor-pointer">Privacy</Link> · <Link to={createPageUrl('Terms')} className="hover:underline cursor-pointer">Terms</Link> · <Link to={createPageUrl('HelpCenter')} className="hover:underline cursor-pointer">More</Link></p>
                            <p className="mt-2">KLIQ365 © 2026 {user?.role === 'admin' && <><Link to={createPageUrl('AdminPanel')} className="font-semibold text-red-600 dark:text-red-400">ADMIN</Link></>}</p>
                          </div>
                        </div>
                      </div>
                    </aside>
                  )}
                  <main ref={contentRef} className={isProfilePage ? 'w-full' : 'flex-1 min-w-0'}>
                    {sidebarOpen && <div className="fixed inset-0 top-20 z-30 bg-black/50 md:hidden" onClick={() => setSidebarOpen(false)} />}
                    {children}
                  </main>
                </div>
              </div>
              <InstallPrompt />
              <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 z-50 safe-bottom">
                <div className="flex justify-around items-center px-2 py-2">
                  <Link to={createPageUrl('Home')} onClick={(e) => { if (currentPageName === 'Home') { e.preventDefault(); scrollToTop(); } }} replace={currentPageName === 'Home'} className="flex flex-col items-center gap-1 p-2 nav-item min-w-[44px] min-h-[44px]" aria-label="Home">
                    <Home className={`w-6 h-6 ${currentPageName === 'Home' ? 'text-blue-600' : 'text-gray-600 dark:text-gray-400'}`} />
                    <span className={`text-xs ${currentPageName === 'Home' ? 'text-blue-600' : 'text-gray-600 dark:text-gray-400'}`}>Home</span>
                  </Link>
                  <Link to={createPageUrl('Videos')} onClick={(e) => { if (currentPageName === 'Videos') { e.preventDefault(); scrollToTop(); } }} replace={currentPageName === 'Videos'} className="flex flex-col items-center gap-1 p-2 nav-item min-w-[44px] min-h-[44px]" aria-label="Videos">
                    <Video className={`w-6 h-6 ${currentPageName === 'Videos' ? 'text-blue-600' : 'text-gray-600 dark:text-gray-400'}`} />
                    <span className={`text-xs ${currentPageName === 'Videos' ? 'text-blue-600' : 'text-gray-600 dark:text-gray-400'}`}>Videos</span>
                  </Link>
                  <Link to={createPageUrl('Messages')} onClick={(e) => { if (currentPageName === 'Messages') { e.preventDefault(); scrollToTop(); } }} replace={currentPageName === 'Messages'} className="flex flex-col items-center gap-1 p-2 nav-item min-w-[44px] min-h-[44px]" aria-label="Messages">
                    <MessageCircle className={`w-6 h-6 ${currentPageName === 'Messages' ? 'text-blue-600' : 'text-gray-600 dark:text-gray-400'}`} />
                    <span className={`text-xs ${currentPageName === 'Messages' ? 'text-blue-600' : 'text-gray-600 dark:text-gray-400'}`}>Messages</span>
                  </Link>
                  <Link to={createPageUrl('Profile')} onClick={(e) => { if (currentPageName === 'Profile') { e.preventDefault(); scrollToTop(); } }} replace={currentPageName === 'Profile'} className="flex flex-col items-center gap-1 p-2 nav-item min-w-[44px] min-h-[44px]" aria-label="Profile">
                    {user?.profile_photo_url ? <img src={user.profile_photo_url} alt="Profile" className="w-6 h-6 rounded-full object-cover" /> : <div className={`w-6 h-6 rounded-full ${currentPageName === 'Profile' ? 'bg-blue-600' : 'bg-gray-400'} flex items-center justify-center text-white text-xs font-bold`}>{user?.full_name?.charAt(0).toUpperCase() || 'U'}</div>}
                    <span className={`text-xs ${currentPageName === 'Profile' ? 'text-blue-600' : 'text-gray-600 dark:text-gray-400'}`}>Profile</span>
                  </Link>
                </div>
              </div>
              <footer className="bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 mt-8 mb-16 md:mb-0">
                <div className="max-w-7xl mx-auto px-4 py-6 flex flex-wrap justify-center gap-6 text-sm text-gray-600 dark:text-gray-400">
                  <Link to={createPageUrl('Privacy')} className="hover:text-blue-600 dark:hover:text-blue-400 hover:underline">Privacy Policy</Link>
                  <Link to={createPageUrl('Terms')} className="hover:text-blue-600 dark:hover:text-blue-400 hover:underline">Terms of Service</Link>
                  <Link to="/copyright" className="hover:text-blue-600 dark:hover:text-blue-400 hover:underline">Copyright / DMCA</Link>
                  <Link to="/appeals" className="hover:text-blue-600 dark:hover:text-blue-400 hover:underline">Appeals</Link>
                  <Link to="/accessibility" className="hover:text-blue-600 dark:hover:text-blue-400 hover:underline">Accessibility</Link>
                  <Link to={createPageUrl('HelpCenter')} className="hover:text-blue-600 dark:hover:text-blue-400 hover:underline">Contact Us</Link>
                  <Link to={createPageUrl('CommunityStandards')} className="hover:text-blue-600 dark:hover:text-blue-400 hover:underline">Community Standards</Link>
                </div>
                <div className="text-center mt-4 text-xs text-gray-500">© 2026 KLIQ365. All rights reserved.</div>
              </footer>
            </div>
          </div>
        </AdminEditProvider>
      </TooltipProvider>
    </HelmetProvider>
  );
}

export default function Layout({ children, currentPageName, onLogout, onLoginRedirect }) {
  return (
    <UserProvider>
      <LayoutContent currentPageName={currentPageName} onLogout={onLogout} onLoginRedirect={onLoginRedirect}>
        {children}
      </LayoutContent>
    </UserProvider>
  );
}
