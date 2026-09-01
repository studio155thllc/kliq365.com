/**
 * KLIQ365 games catalog — keep in sync with src/constants/gamesCatalog.js
 */
const GAMES = [
  {
    id: 'b44_game_1',
    slug: 'chess',
    name: 'Chess',
    type: 'strategy',
    description: 'Classic chess with friends',
    players: 2,
    mode: 'board',
    path: '/games/chess',
  },
  {
    id: 'b44_game_2',
    slug: 'poker',
    name: 'Poker',
    type: 'card',
    description: 'Texas Hold\'em tables with friends',
    players: 2,
    mode: 'table',
    path: '/games/poker',
  },
  {
    id: 'b44_game_3',
    slug: 'puzzles',
    name: 'Puzzles',
    type: 'puzzle',
    description: 'Daily puzzles and brain teasers',
    players: 1,
    mode: 'solo',
    path: '/games/puzzles',
  },
  {
    id: 'b44_game_4',
    slug: 'fortnite',
    name: 'Fortnite',
    type: 'battle_royale',
    description: 'Squad up — share Epic name & lobby code',
    players: 16,
    mode: 'squad',
    path: '/games/fortnite',
    platform: 'Epic Games',
  },
  {
    id: 'b44_game_5',
    slug: 'valorant',
    name: 'Valorant',
    type: 'fps',
    description: '5-stack — share Riot ID & custom code',
    players: 5,
    mode: 'squad',
    path: '/games/valorant',
    platform: 'Riot Games',
  },
  {
    id: 'b44_game_6',
    slug: 'minecraft',
    name: 'Minecraft',
    type: 'sandbox',
    description: 'Realm / server night — share join info',
    players: 8,
    mode: 'squad',
    path: '/games/minecraft',
    platform: 'Minecraft',
  },
];

function getGameBySlug(slug) {
  const s = String(slug || '').trim().toLowerCase();
  return GAMES.find((g) => g.slug === s) || null;
}

function getGameById(id) {
  return GAMES.find((g) => g.id === id) || null;
}

module.exports = { GAMES, getGameBySlug, getGameById };
