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
    <div className="min-h-screen bg-[#0a0a0f] text-white flex flex-col">
      <header className="h-16 flex items-center justify-between px-4 md:px-6 border-b border-white/10 bg-black/40 backdrop-blur-xl">
        <Link to="/games" className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors">
          <ChevronLeft className="w-6 h-6" />
          <span>Back to Games</span>
        </Link>
        <div className="flex items-center gap-3">
          <h1 className="font-bold text-lg hidden sm:block">KLIQ365 Chess</h1>
          <motion.span
            className="px-2.5 py-1 rounded-lg text-xs font-medium bg-amber-500/20 text-amber-400 border border-amber-500/30"
            animate={{ opacity: [1, 0.7, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            Powered by Stockfish
          </motion.span>
        </div>
        <div className="w-24" />
      </header>

      <div className="flex-1 flex flex-col lg:flex-row p-4 md:p-6 gap-6 max-w-7xl mx-auto w-full">
        <div className="flex-1 flex flex-col items-center">
          <div className="rounded-2xl overflow-hidden border-2 border-white/10 shadow-2xl shadow-indigo-500/10">
            <Chessboard
              options={{
                position: game.fen(),
                boardOrientation: orientation,
                onPieceDrop: ({ sourceSquare, targetSquare, piece }) =>
                  onDrop(sourceSquare, targetSquare, piece),
                allowDragging: !gameOver && (mode !== 'ai' || game.turn() === 'w'),
                boardStyle: { borderRadius: 0 },
                darkSquareStyle: { backgroundColor: '#1e293b' },
                lightSquareStyle: { backgroundColor: '#334155' },
                showNotation: true,
              }}
            />
          </div>

          <div className="flex flex-wrap gap-2 mt-4 justify-center">
            <motion.button
              onClick={() => setOrientation((o) => (o === 'white' ? 'black' : 'white'))}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <RotateCcw className="w-4 h-4" />
              Flip board
            </motion.button>
            <motion.button
              onClick={resetGame}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <RotateCcw className="w-4 h-4" />
              New game
            </motion.button>
            <motion.button
              onClick={() => {
                setShowRecord(true);
              }}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-500/30"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <BookMarked className="w-4 h-4" />
              Record state
            </motion.button>
          </div>

          {gameOver && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4 px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-500/30 to-purple-500/30 border border-indigo-500/50"
            >
              <p className="font-bold text-lg text-center">{gameOver}</p>
            </motion.div>
          )}

          {ai.thinking && mode === 'ai' && (
            <p className="mt-2 text-sm text-amber-400 flex items-center gap-2">
              <Bot className="w-4 h-4 animate-pulse" />
              Stockfish is thinking...
            </p>
          )}
        </div>

        <aside className="w-full lg:w-80 space-y-4">
          <div className="rounded-2xl border border-white/10 bg-black/30 p-4 backdrop-blur-xl">
            <h3 className="font-bold mb-3 flex items-center gap-2">
              <Users className="w-4 h-4" />
              Game mode
            </h3>
            <div className="flex gap-2">
              <button
                onClick={() => setMode('ai')}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium ${
                  mode === 'ai' ? 'bg-indigo-500 text-white' : 'bg-white/10 hover:bg-white/20'
                }`}
              >
                <Bot className="w-4 h-4" />
                vs AI
              </button>
              <button
                onClick={() => setMode('friend')}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium ${
                  mode === 'friend' ? 'bg-indigo-500 text-white' : 'bg-white/10 hover:bg-white/20'
                }`}
              >
                <Users className="w-4 h-4" />
                vs Friend
              </button>
            </div>

            {mode === 'ai' && (
              <div className="mt-3">
                <p className="text-xs text-gray-500 mb-1">AI difficulty</p>
                <div className="flex gap-1">
                  {['easy', 'medium', 'hard'].map((d) => (
                    <button
                      key={d}
                      onClick={() => setAiDifficulty(d)}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-medium capitalize ${
                        aiDifficulty === d ? 'bg-indigo-500 text-white' : 'bg-white/5 hover:bg-white/10'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
                {!stockfish.ready && (
                  <p className="text-xs text-amber-400 mt-1">Using fallback AI (Stockfish loading...)</p>
                )}
              </div>
            )}

            {mode === 'friend' && (
              <div className="mt-3 space-y-2">
                <motion.button
                  onClick={() => {
                    const link = generateInvite();
                    setInviteLink(link);
                    navigator.clipboard?.writeText(link);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  }}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-500 font-medium"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  {copied ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
                  {copied ? 'Copied!' : 'Invite friend'}
                </motion.button>
                {inviteLink && (
                  <p className="text-xs text-gray-400 break-all">Share: {inviteLink}</p>
                )}
                <p className="text-xs text-gray-500">Friend joins via link; real-time sync requires server.</p>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-white/10 bg-black/30 p-4 backdrop-blur-xl">
            <h3 className="font-bold mb-2">Move history</h3>
            <div className="max-h-48 overflow-y-auto text-sm text-gray-300 font-mono">
              {moveHistory.length === 0 ? (
                <p className="text-gray-500">No moves yet</p>
              ) : (
                <div className="flex flex-wrap gap-x-3 gap-y-1">
                  {moveHistory.reduce((acc, san, i) => {
                    if (i % 2 === 0) acc.push([Math.floor(i / 2) + 1 + '.', san]);
                    else acc[acc.length - 1].push(san);
                    return acc;
                  }, []).map((pair, i) => (
                    <span key={i}>{pair.join(' ')} </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {chessGames.length > 0 && (
            <div className="rounded-2xl border border-white/10 bg-black/30 p-4 backdrop-blur-xl">
              <h3 className="font-bold mb-2">Saved games</h3>
              <div className="space-y-1 max-h-32 overflow-y-auto">
                {chessGames.slice(0, 5).map((g) => (
                  <div key={g.id} className="text-xs text-gray-400 flex justify-between">
                    <span>{g.status}</span>
                    <span>{new Date(g.createdAt).toLocaleDateString()}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>

      {showRecord && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={() => setShowRecord(false)}>
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-[#1a1a25] rounded-2xl p-6 max-w-md w-full border border-white/10"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-bold text-lg mb-4">Record game state</h3>
            <p className="text-sm text-gray-400 mb-4">
              Save FEN: <code className="text-xs bg-black/50 px-1 rounded">{game.fen()}</code>
            </p>
            <div className="flex gap-2">
              <button onClick={() => setShowRecord(false)} className="flex-1 py-2.5 rounded-xl bg-white/10">
                Cancel
              </button>
              <button onClick={saveGame} className="flex-1 py-2.5 rounded-xl bg-indigo-500 font-medium">
                Save
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
