/**
 * KLIQ365 Chess - Play vs Stockfish AI, vs friend (invite), record states.
 * Uses Stockfish from https://github.com/official-stockfish/Stockfish (WASM build).
 */
import { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Chessboard } from 'react-chessboard';
import { Chess } from 'chess.js';
import { motion } from 'framer-motion';
import { ChevronLeft, Bot, User, Users, Share2, RotateCcw, BookMarked, Copy, Check } from 'lucide-react';
import { useSyncStore } from '@/store/syncStore';

const STOCKFISH_URL = '/stockfish/stockfish-18-lite-single.js';

function useStockfish() {
  const [ready, setReady] = useState(false);
  const [thinking, setThinking] = useState(false);
  const workerRef = useRef(null);
  const resolveRef = useRef(null);

  useEffect(() => {
    const worker = new Worker(STOCKFISH_URL);
    worker.onmessage = (e) => {
      const line = typeof e.data === 'string' ? e.data : e.data?.data || '';
      if (line.startsWith('bestmove ')) {
        const move = line.split(' ')[1];
        if (resolveRef.current) {
          resolveRef.current(move);
          resolveRef.current = null;
        }
        setThinking(false);
      } else if (line === 'readyok') {
        setReady(true);
      } else if (line === 'uciok') {
        worker.postMessage('isready');
      }
    };
    worker.onerror = () => setReady(false);
    worker.postMessage('uci');
    workerRef.current = worker;
    return () => worker.terminate();
  }, []);

  const getBestMove = useCallback((fen, depth = 10, movetime = 1500) => {
    return new Promise((resolve, reject) => {
      if (!workerRef.current || !ready) return reject(new Error('Engine not ready'));
      resolveRef.current = resolve;
      setThinking(true);
      workerRef.current.postMessage(`position fen ${fen}`);
      workerRef.current.postMessage(`go depth ${depth} movetime ${movetime}`);
    });
  }, [ready]);

  return { ready, thinking, getBestMove };
}

function useSimpleAI() {
  const getBestMove = useCallback((fen) => {
    const game = new Chess(fen);
    const moves = game.moves({ verbose: true });
    if (moves.length === 0) return Promise.resolve(null);
    const captures = moves.filter((m) => m.captured);
    const prioritized = captures.length ? captures : moves;
    const idx = Math.floor(Math.random() * prioritized.length);
    const m = prioritized[idx];
    return Promise.resolve(m.from + m.to + (m.promotion || ''));
  }, []);
  return { ready: true, thinking: false, getBestMove };
}

export default function ChessGame() {
  const [searchParams] = useSearchParams();
  const inviteCode = searchParams.get('invite');
  const user = useSyncStore((s) => s.user);
  const chessGames = useSyncStore((s) => s.chessGames) || [];
  const addChessGame = useSyncStore((s) => s.addChessGame);
  const chessInvites = useSyncStore((s) => s.chessInvites) || [];
  const addChessInvite = useSyncStore((s) => s.addChessInvite);

  const [game, setGame] = useState(() => new Chess());
  const [orientation, setOrientation] = useState('white');
  const [mode, setMode] = useState(inviteCode ? 'friend' : 'ai');
  const [aiDifficulty, setAiDifficulty] = useState('medium');
  const [gameOver, setGameOver] = useState(null);
  const [moveHistory, setMoveHistory] = useState([]);
  const [copied, setCopied] = useState(false);
  const [showRecord, setShowRecord] = useState(false);

  const stockfish = useStockfish();
  const simpleAI = useSimpleAI();
  const ai = stockfish.ready ? stockfish : simpleAI;

  const onDrop = useCallback(
    (sourceSquare, targetSquare, piece) => {
      const g = new Chess(game.fen());
      const isPawn = piece && (piece.endsWith('P') || piece.endsWith('p'));
      const promotion = isPawn && (targetSquare[1] === '8' || targetSquare[1] === '1') ? 'q' : undefined;
      const move = g.move({ from: sourceSquare, to: targetSquare, promotion });
      if (!move) return false;
      setGame(g);
      setMoveHistory((h) => [...h, move.san]);
      if (g.isCheckmate() || g.isStalemate() || g.isDraw()) {
        setGameOver(g.isCheckmate() ? (g.turn() === 'b' ? 'White wins!' : 'Black wins!') : 'Draw');
      }
      if (mode === 'ai' && ai.ready && !gameOver) {
        setTimeout(() => {
          const depth = aiDifficulty === 'easy' ? 5 : aiDifficulty === 'medium' ? 10 : 15;
          const movetime = aiDifficulty === 'easy' ? 500 : aiDifficulty === 'medium' ? 1500 : 3000;
          ai.getBestMove(g.fen(), depth, movetime).then((moveStr) => {
            if (!moveStr) return;
            const g2 = new Chess(g.fen());
            const m = g2.move({
              from: moveStr.slice(0, 2),
              to: moveStr.slice(2, 4),
              promotion: moveStr[4] || undefined,
            });
            if (m) {
              setGame(g2);
              setMoveHistory((h) => [...h, m.san]);
              if (g2.isCheckmate() || g2.isStalemate() || g2.isDraw()) {
                setGameOver(g2.isCheckmate() ? (g2.turn() === 'b' ? 'White wins!' : 'Black wins!') : 'Draw');
              }
            }
          });
        }, 300);
      }
      return true;
    },
    [game.fen(), mode, aiDifficulty, ai, gameOver]
  );

  const saveGame = useCallback(() => {
    const record = {
      id: `chess_${Date.now()}`,
      fen: game.fen(),
      moveHistory,
      status: gameOver || 'ongoing',
      whitePlayer: user?.username || 'Player',
      blackPlayer: mode === 'ai' ? 'Stockfish' : 'Opponent',
      createdAt: new Date().toISOString(),
    };
    addChessGame(record);
    setShowRecord(false);
  }, [game, moveHistory, gameOver, mode, user?.username, addChessGame]);

  const resetGame = useCallback(() => {
    setGame(new Chess());
    setMoveHistory([]);
    setGameOver(null);
  }, []);

  const generateInvite = useCallback(() => {
    const code = Math.random().toString(36).slice(2, 8).toUpperCase();
    addChessInvite({
      id: `inv_${Date.now()}`,
      code,
      fromUsername: user?.username,
      fromName: user?.name,
      status: 'pending',
      createdAt: new Date().toISOString(),
    });
    return `${window.location.origin}/games/chess?invite=${code}`;
  }, [user, addChessInvite]);

  const [inviteLink, setInviteLink] = useState('');

  return (
    <div className="min-h-screen bg-[#020617] text-white flex flex-col relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-32 -left-32 h-72 w-72 rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="absolute top-1/3 -right-32 h-80 w-80 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="absolute bottom-0 inset-x-0 h-48 bg-gradient-to-t from-black/80 to-transparent" />
      </div>

      <header className="relative z-10 h-16 flex items-center justify-between px-4 md:px-8 border-b border-white/10 bg-black/40 backdrop-blur-2xl">
        <Link
          to="/games"
          className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors"
        >
          <ChevronLeft className="w-5 h-5" />
          <span className="text-sm font-medium">Back to Games</span>
        </Link>
        <div className="flex items-center gap-3">
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            className="hidden sm:flex flex-col items-end"
          >
            <span className="text-[11px] uppercase tracking-[0.25em] text-emerald-400/80">
              KLIQ365 • REALTIME
            </span>
            <span className="text-sm font-semibold">Chess Arena</span>
          </motion.div>
          <motion.span
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium bg-amber-500/20 text-amber-300 border border-amber-500/40"
            animate={{ opacity: [1, 0.7, 1] }}
            transition={{ duration: 2.2, repeat: Infinity }}
          >
            <Bot className="w-3 h-3" />
            Powered by Stockfish
          </motion.span>
        </div>
        <div className="w-16" />
      </header>

      <main className="relative z-10 flex-1 w-full max-w-7xl mx-auto px-4 md:px-8 py-6 md:py-10">
        <div className="mb-6 md:mb-10 grid gap-4 md:grid-cols-[minmax(0,1.8fr)_minmax(0,1.2fr)] items-start">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="space-y-2"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] text-gray-300 backdrop-blur">
              <span className="text-xs">♔</span>
              <span>KLIQ365 Chess</span>
              <span className="h-1 w-1 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-emerald-300/80">Live session</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black tracking-tight">
              Play vs Stockfish AI or invite friends in a cinematic board experience.
            </h1>
            <p className="text-sm md:text-base text-gray-400 max-w-2xl">
              Smart difficulty, shareable invites, saved game states, and smooth animations –
              designed for focused strategy and beautiful spectatorship.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05, duration: 0.4 }}
            className="grid grid-cols-2 gap-3 text-xs md:text-[13px]"
          >
            <div className="rounded-2xl border border-white/10 bg-white/5 p-3 backdrop-blur">
              <p className="text-[11px] uppercase tracking-wide text-gray-400 mb-1">
                Session
              </p>
              <p className="font-semibold flex items-center gap-1">
                {mode === 'ai' ? 'Vs Stockfish' : 'Vs Friend'}
              </p>
              <p className="text-[12px] text-gray-400 mt-1">
                {mode === 'ai'
                  ? `Difficulty: ${aiDifficulty.charAt(0).toUpperCase()}${aiDifficulty.slice(1)}`
                  : inviteCode
                  ? 'Invite link attached'
                  : 'Generate & share an invite link'}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-emerald-500/20 via-sky-500/10 to-indigo-500/20 p-3 backdrop-blur">
              <p className="text-[11px] uppercase tracking-wide text-gray-200/90 mb-1">
                Engine status
              </p>
              <p className="font-semibold flex items-center gap-2">
                <span
                  className={`h-2 w-2 rounded-full ${
                    stockfish.ready ? 'bg-emerald-400' : 'bg-amber-400'
                  }`}
                />
                {stockfish.ready ? 'Stockfish online' : 'Fallback AI active'}
              </p>
              <p className="text-[12px] text-gray-200/80 mt-1">
                {ai.thinking && mode === 'ai'
                  ? 'Calculating best move...'
                  : 'Make a move to start the analysis.'}
              </p>
            </div>
          </motion.div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,2.1fr)_minmax(320px,1fr)] items-start">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08, duration: 0.4 }}
            className="flex flex-col items-center"
          >
            <div className="relative w-full max-w-[520px]">
              <div className="absolute -inset-[1px] rounded-[26px] bg-gradient-to-br from-emerald-400/60 via-sky-500/50 to-indigo-500/60 opacity-80 blur-md" />
              <div className="relative rounded-[22px] bg-black/80 border border-white/10 shadow-[0_0_40px_rgba(15,23,42,0.9)] overflow-hidden">
                <Chessboard
                  id="kliq365-chessboard"
                  position={game.fen()}
                  boardOrientation={orientation}
                  onPieceDrop={(sourceSquare, targetSquare, piece) =>
                    onDrop(sourceSquare, targetSquare, piece)
                  }
                  arePiecesDraggable={!gameOver && (mode !== 'ai' || game.turn() === 'w')}
                  customBoardStyle={{ borderRadius: 0 }}
                  customDarkSquareStyle={{ backgroundColor: '#020617' }}
                  customLightSquareStyle={{ backgroundColor: '#0f172a' }}
                  showNotation
                />
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5 text-xs md:text-sm">
              <motion.button
                onClick={() => setOrientation((o) => (o === 'white' ? 'black' : 'white'))}
                className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 hover:bg-white/10 border border-white/15 shadow-sm"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
              >
                <RotateCcw className="w-4 h-4" />
                Flip board
              </motion.button>
              <motion.button
                onClick={resetGame}
                className="flex items-center gap-2 px-4 py-2 rounded-full bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-100"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
              >
                <RotateCcw className="w-4 h-4" />
                New game
              </motion.button>
              <motion.button
                onClick={() => {
                  setShowRecord(true);
                }}
                className="flex items-center gap-2 px-4 py-2 rounded-full bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-500/40 text-indigo-50"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
              >
                <BookMarked className="w-4 h-4" />
                Record state
              </motion.button>
            </div>

            {gameOver && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-5 px-6 py-3 rounded-2xl bg-gradient-to-r from-emerald-500/20 via-sky-500/10 to-indigo-500/20 border border-emerald-400/40 shadow-lg"
              >
                <p className="font-semibold text-center text-sm md:text-base">{gameOver}</p>
              </motion.div>
            )}
          </motion.div>

          <aside className="space-y-4 md:space-y-5 text-xs md:text-sm">
            <div className="rounded-2xl border border-white/10 bg-black/60 p-4 md:p-5 backdrop-blur-xl shadow-lg shadow-black/40">
              <h3 className="font-semibold mb-3 flex items-center gap-2 text-sm md:text-[15px]">
                <Users className="w-4 h-4" />
                Game setup
              </h3>
              <div className="flex gap-2 mb-3">
                <button
                  onClick={() => setMode('ai')}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs md:text-sm font-medium ${
                    mode === 'ai'
                      ? 'bg-indigo-500 text-white shadow-[0_0_20px_rgba(129,140,248,0.7)]'
                      : 'bg-white/5 hover:bg-white/10 text-gray-200'
                  }`}
                >
                  <Bot className="w-4 h-4" />
                  vs AI
                </button>
                <button
                  onClick={() => setMode('friend')}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs md:text-sm font-medium ${
                    mode === 'friend'
                      ? 'bg-emerald-500 text-white shadow-[0_0_20px_rgba(52,211,153,0.7)]'
                      : 'bg-white/5 hover:bg-white/10 text-gray-200'
                  }`}
                >
                  <Users className="w-4 h-4" />
                  vs Friend
                </button>
              </div>

              {mode === 'ai' && (
                <div className="space-y-2.5">
                  <p className="text-[11px] uppercase tracking-wide text-gray-400">
                    AI difficulty
                  </p>
                  <div className="flex gap-1.5">
                    {['easy', 'medium', 'hard'].map((d) => (
                      <button
                        key={d}
                        onClick={() => setAiDifficulty(d)}
                        className={`flex-1 py-1.5 rounded-lg text-[12px] font-medium capitalize ${
                          aiDifficulty === d
                            ? 'bg-indigo-500 text-white border border-indigo-300/70'
                            : 'bg-white/5 hover:bg-white/10 text-gray-200 border border-white/5'
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                  {!stockfish.ready && (
                    <p className="text-[12px] text-amber-300/90 flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
                      Using fallback AI while Stockfish initializes.
                    </p>
                  )}
                </div>
              )}

              {mode === 'friend' && (
                <div className="mt-3 space-y-2.5">
                  <motion.button
                    onClick={() => {
                      const link = generateInvite();
                      setInviteLink(link);
                      navigator.clipboard?.writeText(link);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    }}
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-indigo-500 font-medium shadow-[0_0_25px_rgba(56,189,248,0.7)]"
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                  >
                    {copied ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
                    {copied ? 'Invite link copied!' : 'Generate invite link'}
                  </motion.button>
                  {inviteLink && (
                    <p className="text-[11px] text-gray-300/90 break-all">
                      Share this link with your friend:
                      <br />
                      <span className="font-mono text-[11px] text-emerald-300/90">
                        {inviteLink}
                      </span>
                    </p>
                  )}
                  <p className="text-[11px] text-gray-400">
                    Real-time sync requires a connected server – perfect for in-person or
                    shared-screen play.
                  </p>
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-white/10 bg-black/70 p-4 md:p-5 backdrop-blur-xl">
              <h3 className="font-semibold mb-2.5 text-sm md:text-[15px]">Move history</h3>
              <div className="max-h-48 overflow-y-auto text-[12px] text-gray-200/90 font-mono pr-1.5 custom-scrollbar-thin">
                {moveHistory.length === 0 ? (
                  <p className="text-gray-500 text-[12px]">Your game has not started yet.</p>
                ) : (
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1">
                    {moveHistory
                      .reduce((acc, san, i) => {
                        if (i % 2 === 0) acc.push([Math.floor(i / 2) + 1 + '.', san]);
                        else acc[acc.length - 1].push(san);
                        return acc;
                      }, [])
                      .map((pair, i) => (
                        <span key={i} className="whitespace-nowrap">
                          {pair.join(' ')}
                        </span>
                      ))}
                  </div>
                )}
              </div>
            </div>

            {chessGames.length > 0 && (
              <div className="rounded-2xl border border-white/10 bg-black/70 p-4 md:p-5 backdrop-blur-xl">
                <h3 className="font-semibold mb-2.5 text-sm md:text-[15px]">Saved games</h3>
                <div className="space-y-1.5 max-h-32 overflow-y-auto text-[12px] text-gray-300/90">
                  {chessGames.slice(0, 5).map((g) => (
                    <div
                      key={g.id}
                      className="flex justify-between items-center rounded-lg bg-white/5 px-2 py-1"
                    >
                      <span className="capitalize">{g.status}</span>
                      <span className="text-[11px] text-gray-400">
                        {new Date(g.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      </main>

      {showRecord && (
        <div
          className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
          onClick={() => setShowRecord(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-[#020617] rounded-2xl p-6 md:p-7 max-w-md w-full border border-white/10 shadow-2xl shadow-black/70"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-semibold text-lg mb-3.5 flex items-center gap-2">
              <BookMarked className="w-4 h-4" />
              Record game state
            </h3>
            <p className="text-sm text-gray-300 mb-4">
              We&apos;ll save the current FEN position and move history so you can review or
              continue later.
            </p>
            <p className="text-xs text-gray-400 mb-4 break-all">
              FEN:{' '}
              <code className="text-[11px] bg-black/60 px-1.5 py-0.5 rounded-md border border-white/10">
                {game.fen()}
              </code>
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setShowRecord(false)}
                className="flex-1 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                onClick={saveGame}
                className="flex-1 py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-sm font-semibold shadow-[0_0_22px_rgba(129,140,248,0.9)]"
              >
                Save game
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
