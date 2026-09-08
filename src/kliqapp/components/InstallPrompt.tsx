import { useEffect, useState } from "react";
import { X, Download } from "lucide-react";
import {
  canInstall,
  isInstalled,
  onInstallAvailabilityChange,
  promptInstall,
} from "../lib/pwa";

const DISMISS_KEY = "kliq365_install_dismissed";

/**
 * Banner that offers "Install Kliq365" when the browser allows it.
 * Hidden when already installed or previously dismissed this session.
 */
export function InstallPrompt() {
  const [available, setAvailable] = useState(false);
  const [dismissed, setDismissed] = useState(
    () => typeof window !== "undefined" && sessionStorage.getItem(DISMISS_KEY) === "1",
  );

  useEffect(() => {
    setAvailable(canInstall() && !isInstalled());
    return onInstallAvailabilityChange(() => setAvailable(canInstall() && !isInstalled()));
  }, []);

  if (!available || dismissed) return null;

  const install = async () => {
    const accepted = await promptInstall();
    if (!accepted) {
      sessionStorage.setItem(DISMISS_KEY, "1");
      setDismissed(true);
    }
  };

  const dismiss = () => {
    sessionStorage.setItem(DISMISS_KEY, "1");
    setDismissed(true);
  };

  return (
    <div className="fixed inset-x-0 bottom-16 z-40 flex justify-center px-4 md:bottom-6">
      <div className="flex w-full max-w-md items-center gap-3 rounded-2xl border border-border bg-card p-3 shadow-xl">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-lg font-bold text-primary-foreground">
          K
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-foreground">Install Kliq365</p>
          <p className="truncate text-xs text-muted-foreground">
            Add to your home screen for the full app experience.
          </p>
        </div>
        <button
          onClick={install}
          className="flex shrink-0 items-center gap-1.5 rounded-full bg-primary px-3.5 py-2 text-xs font-bold text-primary-foreground transition hover:opacity-90"
        >
          <Download className="h-3.5 w-3.5" />
          Install
        </button>
        <button
          onClick={dismiss}
          aria-label="Dismiss install prompt"
          className="shrink-0 rounded-full p-1.5 text-muted-foreground transition hover:bg-accent hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
