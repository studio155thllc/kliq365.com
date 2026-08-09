/**
 * Desktop left sidebar: nav, Quick Access (Premium, Create & Discover, Connect, Explore, Business), footer.
 * Extracted to keep DesktopApp.jsx smaller and reduce IDE load.
 */
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Home, Search, Video, Film, Radio, Zap, Bookmark, MessageCircle, Bell, User,
  Crown, ChevronRight, ExternalLink, LogOut, Bot, UserPlus, Users, Rss,
  ShoppingBag, Gamepad2, Calendar, Clock, Megaphone, BarChart3, LayoutDashboard,
  MessageSquare, Database, Heart, Shield,
} from 'lucide-react';

export function DesktopLeftSidebar({
  theme,
  darkMode,
  activeTab,
  showFullScreenProfile,
  onProfileClick,
  messages = 0,
  notifications = 0,
  user,
  onEditProfile,
  onThemeToggle,
}) {
  const navigate = useNavigate();
  const isAdmin = user?.role === 'admin';

  const navItems = [
    { id: 'home', path: '/', icon: Home, label: 'Home' },
    { id: 'discover', path: '/discover', icon: Search, label: 'Discover' },
    { id: 'kliqtube', path: '/kliqtube', icon: Video, label: 'KliqTube' },
    { id: 'reels', path: '/reels', icon: Film, label: 'Reels' },
    { id: 'live', path: '/live', icon: Radio, label: 'Live' },
    { id: 'studio', path: '/studio', icon: Zap, label: 'Studio' },
    { id: 'collections', path: '/collections', icon: Bookmark, label: 'Collections' },
    { id: 'dating', path: '/dating', icon: Heart, label: 'Dating' },
    { id: 'messages', path: '/messages', icon: MessageCircle, label: 'Messages', badge: messages },
    { id: 'notifications', path: '/notifications', icon: Bell, label: 'Alerts', badge: notifications },
    { id: 'profile', path: '/profile', icon: User, label: 'Profile', onClick: true },
  ];

  const quickLinks = {
    premium: [{ path: '/kliq-pro', icon: Crown, label: 'Kliq Pro', gradient: 'from-amber-500 to-orange-500' }],
    create: [
      { path: '/kliqtube', icon: Video, label: 'KliqTube', gradient: 'from-red-500 to-orange-500' },
      { path: '/studio', icon: Zap, label: 'Creator Studio', gradient: 'from-amber-500 to-orange-500' },
      { path: '/collections', icon: Bookmark, label: 'Collections', gradient: 'from-violet-500 to-purple-500' },
      { path: '/reels', icon: Film, label: 'Reels', gradient: 'from-pink-500 to-rose-500' },
      ...(isAdmin ? [{ path: '/admin/agents', icon: Bot, label: 'AI Tools', gradient: 'from-indigo-500 to-purple-500' }] : []),
    ],
    connect: [
      { path: '/dating', icon: Heart, label: 'RealConnect Dating', gradient: 'from-rose-500 to-orange-500' },
      { path: '/discover', icon: UserPlus, label: 'Friends', gradient: 'from-sky-500 to-blue-500' },
      { path: '/groups', icon: Users, label: 'Groups', gradient: 'from-green-500 to-teal-500' },
      { path: '/', icon: Rss, label: 'Feeds', gradient: 'from-orange-500 to-amber-500' },
      { path: '/saved', icon: Bookmark, label: 'Saved & Collections', gradient: 'from-violet-500 to-purple-500' },
    ],
    explore: [
      { path: '/marketplace', icon: ShoppingBag, label: 'Marketplace', gradient: 'from-emerald-500 to-teal-500' },
      { path: '/games', icon: Gamepad2, label: 'Gaming', gradient: 'from-purple-500 to-pink-500' },
      { path: '/events', icon: Calendar, label: 'Events', gradient: 'from-amber-500 to-orange-500' },
      { path: '/collections', icon: Clock, label: 'Memories', gradient: 'from-yellow-500 to-amber-500' },
    ],
    business: [
      { path: '/kliq-pro', icon: Megaphone, label: 'Ad Center', gradient: 'from-cyan-500 to-teal-500' },
      { path: '/kliq-pro', icon: BarChart3, label: 'Ads Manager', gradient: 'from-teal-500 to-emerald-500' },
      { path: '/kliq-pro', icon: LayoutDashboard, label: 'Dashboard', gradient: 'from-slate-500 to-gray-600' },
      ...(isAdmin
        ? [{ path: '/admin/agents', icon: MessageSquare, label: 'Chat with AI', gradient: 'from-indigo-500 to-violet-500' }]
        : []),
      ...(isAdmin
        ? [{ path: '/admin/export', icon: Database, label: 'Data Export', gradient: 'from-rose-500 to-red-500' }]
        : []),
      ...(isAdmin
        ? [{ path: '/admin/security', icon: Shield, label: 'Security Center', gradient: 'from-emerald-500 to-teal-500' }]
        : []),
    ],
  };

  return (
    <aside className={`hidden lg:flex flex-col w-72 fixed left-0 top-16 h-[calc(100vh-4rem)] overflow-hidden ${darkMode ? 'border-r border-white/5' : 'border-r border-gray-200'} px-4 pt-4`}>
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain scrollbar-thin pb-4">
        <nav className="space-y-1">
          {navItems.map((item) =>
            item.onClick ? (
              <motion.button
                key={item.id}
                onClick={() => { onProfileClick(); navigate('/profile'); }}
                className={`w-full flex items-center gap-4 px-4 py-3.5 rounded-2xl transition-all duration-300 ${
                  showFullScreenProfile ? 'bg-gradient-to-r from-indigo-500/20 to-purple-500/20 border border-indigo-500/30' : theme.hover
                }`}
                whileHover={{ x: 4 }}
                whileTap={{ scale: 0.98 }}
              >
                <div className={`p-2.5 rounded-xl transition-all duration-300 ${
                  showFullScreenProfile ? 'bg-gradient-to-r from-indigo-500 to-purple-500 shadow-lg shadow-indigo-500/30' : (darkMode ? 'bg-white/5' : 'bg-gray-100')
                }`}>
                  <item.icon className={`w-5 h-5 ${showFullScreenProfile ? 'text-white' : theme.textSecondary}`} />
                </div>
                <span className={`font-semibold ${showFullScreenProfile ? theme.text : theme.textSecondary}`}>{item.label}</span>
              </motion.button>
            ) : (
              <Link key={item.id} to={item.path} className="block min-h-[44px] touch-manipulation">
                <motion.div
                  className={`w-full flex items-center gap-4 px-4 py-3.5 rounded-2xl transition-all duration-300 ${
                    activeTab === item.id ? 'bg-gradient-to-r from-indigo-500/20 to-purple-500/20 border border-indigo-500/30' : theme.hover
                  }`}
                  whileHover={{ x: 4 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <div className={`p-2.5 rounded-xl transition-all duration-300 ${
                    activeTab === item.id ? 'bg-gradient-to-r from-indigo-500 to-purple-500 shadow-lg shadow-indigo-500/30' : (darkMode ? 'bg-white/5' : 'bg-gray-100')
                  }`}>
                    <item.icon className={`w-5 h-5 ${activeTab === item.id ? 'text-white' : theme.textSecondary}`} />
                  </div>
                  <span className={`font-semibold ${activeTab === item.id ? theme.text : theme.textSecondary}`}>{item.label}</span>
                  {(item.badge || 0) > 0 && (
                    <span className="ml-auto px-2.5 py-0.5 bg-gradient-to-r from-red-500 to-pink-500 text-white text-xs font-bold rounded-full">{item.badge}</span>
                  )}
                </motion.div>
              </Link>
            )
          )}
        </nav>

        <div className={`my-6 h-px ${darkMode ? 'bg-white/10' : 'bg-gray-200'}`} />

        <div className="space-y-6">
          {[
            { key: 'premium', title: 'Premium', links: quickLinks.premium },
            { key: 'create', title: 'Create & Discover', links: quickLinks.create },
            { key: 'connect', title: 'Connect', links: quickLinks.connect },
            { key: 'explore', title: 'Explore', links: quickLinks.explore },
            { key: 'business', title: 'Business', links: quickLinks.business },
          ].map((section) => (
            <div key={section.key}>
              <h3 className={`px-4 py-2 text-xs font-bold uppercase tracking-wider ${theme.textMuted}`}>{section.title}</h3>
              <div className="space-y-1">
                {section.links.map((link, idx) => (
                  <Link key={idx} to={link.path} className="block min-h-[44px] touch-manipulation">
                    <motion.div
                      className={`w-full flex items-center gap-4 px-4 py-3 rounded-2xl ${theme.hover} transition-all group`}
                      whileHover={{ x: 4 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      <div className={`p-2 rounded-xl bg-gradient-to-r ${link.gradient}`}>
                        <link.icon className="w-4 h-4 text-white" />
                      </div>
                      <span className={`text-sm font-medium ${theme.textSecondary}`}>{link.label}</span>
                    </motion.div>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <footer className={`flex-shrink-0 pt-4 pb-4 mt-auto border-t ${theme.border}`}>
        <div className={`flex flex-wrap items-center gap-x-1 gap-y-1 text-xs ${theme.textMuted}`}>
          <Link to="/privacy" className="hover:underline hover:text-indigo-400 transition-colors">Privacy</Link>
          <span>·</span>
          <Link to="/consumer-health-privacy" className="hover:underline hover:text-indigo-400 transition-colors">Consumer Health Privacy</Link>
          <span>·</span>
          <Link to="/terms" className="hover:underline hover:text-indigo-400 transition-colors">Terms</Link>
          <span>·</span>
          <Link to="/community" className="hover:underline hover:text-indigo-400 transition-colors">Community</Link>
          <span>·</span>
          <Link to="/help" className="hover:underline hover:text-indigo-400 transition-colors">Help</Link>
          <span>·</span>
          <Link to="/careers" className="hover:underline hover:text-indigo-400 transition-colors">Careers</Link>
          <span>·</span>
          <Link to="/advertising" className="hover:underline hover:text-indigo-400 transition-colors">Advertising</Link>
          <span>·</span>
          <Link to="/ad-choices" className="hover:underline hover:text-indigo-400 transition-colors">Ad Choices</Link>
          <span>·</span>
          <Link to="/cookies" className="hover:underline hover:text-indigo-400 transition-colors">Cookies</Link>
          <span>·</span>
          <Link to="/official" className="hover:underline hover:text-indigo-400 transition-colors">Official</Link>
          <span>·</span>
          <Link to="/trust" className="hover:underline hover:text-indigo-400 transition-colors">Trust</Link>
          <span>·</span>
          <Link to="/more" className="hover:underline hover:text-indigo-400 transition-colors">More</Link>
        </div>
      </footer>
    </aside>
  );
}
