/**
 * Games hub — catalog, leaderboards, scores, and friend challenges wired to the
 * live KLIQ365 backend. Renders the real <Games/> experience.
 */
import { useNavigate } from 'react-router-dom';
import { Games } from '@/kliq365/components/Games';
import SEOEnhanced from '@/components/SEOEnhanced';

export default function GamesHub() {
  const navigate = useNavigate();
  return (
    <main className="min-h-screen bg-background p-6 text-foreground">
      <SEOEnhanced
        title="Games — leaderboards & challenges | KLIQ365"
        description="Play KLIQ365 games, climb live leaderboards, track your personal best, and challenge friends. Chess, poker, puzzles, and more."
        keywords="KLIQ365, games, leaderboard, challenges, chess, poker, puzzles"
      />
      <div className="mx-auto flex max-w-3xl flex-col gap-4">
        <header>
          <h1 className="text-xl font-semibold">Games</h1>
          <p className="text-sm text-muted-foreground">
            Play, climb the leaderboard, and challenge friends. Live data from the KLIQ365 API.
          </p>
        </header>
        <Games onOpenProfile={(username) => navigate(`/user/${username}`)} />
      </div>
    </main>
  );
}
