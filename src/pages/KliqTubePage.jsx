/**
 * KliqTube — real video platform (browse, watch, like, comment, subscribe, upload).
 * Backed by the KLIQ365 API (/api/videos + Mux). No mock data.
 */
import { KliqTube } from '@/kliq365/components/KliqTube';

export default function KliqTubePage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-6xl px-4 py-6">
        <header className="mb-5">
          <h1 className="text-2xl font-bold">KliqTube</h1>
          <p className="text-sm text-muted-foreground">
            Browse, watch, and upload videos. Live from the KLIQ365 API.
          </p>
        </header>
        <KliqTube />
      </div>
    </div>
  );
}
