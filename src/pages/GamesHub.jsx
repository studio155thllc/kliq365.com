/**
 * KLIQ365 Games Hub - Play Chess, Poker, Puzzles, and more
 */
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import SEOEnhanced from '@/components/SEOEnhanced';
import { GAMES_CATALOG } from '@/constants/gamesCatalog';
import { seedGames } from '@/data';

const seedByName = Object.fromEntries(seedGames.map((g) => [g.name, g]));

export default function GamesHub({ embedded = false }) {
  const games = GAMES_CATALOG.map((g) => {
    const seed = seedByName[g.name];
    return {
      ...g,
      description: seed?.description || g.description || '',
      type: seed?.type,
    };
  });

  const shellClass = embedded ? '' : 'min-h-screen bg-[#0a0a0f] text-white';

  return (
    <div className={shellClass}>
      <SEOEnhanced
        title="Play Games"
        description="Play chess, poker, puzzles, and squad lobbies on KLIQ365 with Stockfish AI, friend invites, and session APIs."
        keywords="KLIQ365, games, chess, poker, puzzles, Fortnite, Valorant, Minecraft"
      />
      {!embedded && (
        <header className="h-16 flex items-center px-4 md:px-6 border-b border-white/10">
          <Link to="/" className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors">
            <ChevronRight className="w-6 h-6 rotate-180" />
            Back
          </Link>
        </header>
      )}

      <div className="max-w-4xl mx-auto px-4 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <h1 className="text-4xl md:text-5xl font-black mb-2">Play Games</h1>
          <p className="text-gray-400 text-lg">Chess, poker tables, daily puzzles, and squad lobbies</p>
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
