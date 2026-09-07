import { useNavigate } from "react-router-dom";
import { Communities } from "./components/Communities";

/**
 * Standalone page hosting the Communities ("Kliqs") experience wired to the
 * live KLIQ365 backend. Reachable at /kliq-communities.
 */
export default function KliqCommunitiesPage() {
  const navigate = useNavigate();
  return (
    <main className="min-h-screen bg-background p-6 text-foreground">
      <div className="mx-auto flex max-w-3xl flex-col gap-4">
        <header>
          <h1 className="text-xl font-semibold">Kliqs — Communities</h1>
          <p className="text-sm text-muted-foreground">
            Join topic-based communities. Live data from the KLIQ365 API.
          </p>
        </header>
        <Communities onOpenProfile={(username) => navigate(`/user/${username}`)} />
      </div>
    </main>
  );
}
