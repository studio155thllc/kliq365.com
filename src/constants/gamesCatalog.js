/**
 * Games catalog — keep in sync with backend/lib/gamesCatalog.js
 */
export const GAMES_CATALOG = [
  { id: 'b44_game_1', slug: 'chess', name: 'Chess', path: '/games/chess', mode: 'board', icon: '♔', gradient: 'from-amber-600 to-amber-800', badge: 'Stockfish' },
  { id: 'b44_game_2', slug: 'poker', name: 'Poker', path: '/games/poker', mode: 'table', icon: '🃏', gradient: 'from-red-600 to-rose-800', badge: 'Hold\'em' },
  { id: 'b44_game_3', slug: 'puzzles', name: 'Puzzles', path: '/games/puzzles', mode: 'solo', icon: '🧩', gradient: 'from-violet-600 to-purple-800', badge: 'Daily' },
  { id: 'b44_game_4', slug: 'fortnite', name: 'Fortnite', path: '/games/fortnite', mode: 'squad', icon: '🎯', gradient: 'from-cyan-600 to-blue-800', badge: 'Squad' },
  { id: 'b44_game_5', slug: 'valorant', name: 'Valorant', path: '/games/valorant', mode: 'squad', icon: '🔫', gradient: 'from-red-500 to-orange-700', badge: '5-stack' },
  { id: 'b44_game_6', slug: 'minecraft', name: 'Minecraft', path: '/games/minecraft', mode: 'squad', icon: '⛏️', gradient: 'from-green-600 to-emerald-800', badge: 'Realm' },
];

export function getGameBySlug(slug) {
  return GAMES_CATALOG.find((g) => g.slug === String(slug || '').toLowerCase()) || null;
}

export const HUB_GAMES = GAMES_CATALOG.filter((g) => g.slug !== 'chess');
