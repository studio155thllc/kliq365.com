import { Toaster } from "sonner";
import { StoriesBar } from "./components/StoriesBar";

/**
 * Standalone page hosting the modern Stories experience wired to the live
 * KLIQ365 backend. Reachable at /kliq-stories.
 */
export default function KliqStoriesPage() {
  return (
    <main className="min-h-screen bg-background p-6 text-foreground">
      <div className="mx-auto flex max-w-2xl flex-col gap-4">
        <header>
          <h1 className="text-xl font-semibold">KLIQ365 Stories</h1>
          <p className="text-sm text-muted-foreground">
            Add a 24-hour story and tap any ring to watch. Live data from the KLIQ365 API.
          </p>
        </header>
        <StoriesBar />
      </div>
      <Toaster position="top-center" richColors />
    </main>
  );
}
