/**
 * KLIQ365 Games Hub - Play Chess, Poker, Puzzles, and more
 */
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Gamepad2, Crown, Sparkles, ChevronRight } from 'lucide-react';
import SEOEnhanced from '@/components/SEOEnhanced';
import { seedGames } from '@/data';

export default function GamesHub() {
  const games = [
    {
      id: 'chess',
      name: 'KLIQ365 Chess',
      description: 'Play vs Stockfish AI or invite friends, powered by KLIQ365.',
      icon: '♔',
      path: '/games/chess',
      gradient: 'from-amber-600 to-amber-800',
      badge: 'Stockfish',
    },
    ...seedGames.filter((g) => g.name !== 'Chess').map((g) => ({
      id: g.id,
      name: g.name,
      description: g.description,
      icon: '🎮',
      path: '/games',
      gradient: 'from-purple-500 to-pink-500',
      badge: null,
    })),
  ];

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white">
      <SEOEnhanced
        title="Play Games"
        description="Play chess, puzzles, and social games on KLIQ365 with Stockfish AI support, friend invites, and progress-friendly game sessions."
        keywords="KLIQ365, games, chess, Stockfish, puzzles"
      />
      <header className="h-16 flex items-center px-4 md:px-6 border-b border-white/10">
        <Link to="/" className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors">
          <ChevronRight className="w-6 h-6 rotate-180" />
          Back
        </Link>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <h1 className="text-4xl md:text-5xl font-black mb-2">Play Games</h1>
          <p className="text-gray-400 text-lg">Chess with Stockfish AI, invite friends, record states & more</p>
        </motion.div>

        <div className="grid gap-6 md:grid-cols-2">
          {games.map((game, i) => (
            <Link key={game.id} to={game.path}>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className={`rounded-2xl border border-white/10 bg-gradient-to-br ${game.gradient} p-6 hover:border-indigo-500/50 transition-all group`}
                whileHover={{ y: -4, scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-4xl mb-2">{game.icon}</div>
                    <h2 className="text-xl font-bold">{game.name}</h2>
                    <p className="text-white/80 text-sm mt-1">{game.description}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {game.badge && (
                      <span className="px-2 py-0.5 rounded-lg bg-black/30 text-xs font-medium">
                        {game.badge}
                      </span>
                    )}
                    <ChevronRight className="w-5 h-5 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </div>
              </motion.div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
