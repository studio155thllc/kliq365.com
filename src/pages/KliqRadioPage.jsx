/**
 * KliqRadio — creator-owned station directory wired to the live KLIQ365 backend.
 * Renders the real <Radio/> experience (station directory, follow, live
 * listener heartbeats, persistent now-playing bar).
 */
import { useNavigate } from 'react-router-dom';
import { Radio } from '@/kliq365/components/Radio';
import SEOEnhanced from '@/components/SEOEnhanced';

export default function KliqRadioPage() {
  const navigate = useNavigate();
  return (
    <main className="min-h-screen bg-background p-6 text-foreground">
      <SEOEnhanced
        title="KliqRadio — creator-owned stations | KLIQ365"
        description="Follow creator-owned KliqRadio stations, see who's listening live, and tune in with a persistent now-playing bar. Only licensed, creator-owned audio."
        keywords="kliq radio, creator radio, live listeners, kliq365"
      />
      <div className="mx-auto flex max-w-3xl flex-col gap-4">
        <header>
          <h1 className="text-xl font-semibold">KliqRadio</h1>
          <p className="text-sm text-muted-foreground">
            Creator-owned stations with live listener counts. Live data from the KLIQ365 API.
          </p>
        </header>
        <Radio onOpenProfile={(username) => navigate(`/user/${username}`)} />
      </div>
    </main>
  );
}
