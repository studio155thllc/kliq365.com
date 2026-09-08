import { useEffect, useState } from "react";
import { AppShell, type KliqView } from "./AppShell";
import { InstallPrompt } from "./InstallPrompt";
import { registerServiceWorker } from "../lib/pwa";
import { Feed } from "./Feed";
import { Reels } from "./Reels";
import { KliqTube } from "./KliqTube";
import { Explore } from "./Explore";
import { LiveView } from "./LiveView";
import { Messages } from "./Messages";
import { Notifications } from "./Notifications";
import { Communities } from "./Communities";
import { Marketplace } from "./Marketplace";
import { Monetize } from "./Monetize";
import { Dating } from "./Dating";
import { Radio } from "./Radio";
import { Games } from "./Games";
import { Analytics } from "./Analytics";
import { Events } from "./Events";
import { Jobs } from "./Jobs";
import { Polls } from "./Polls";
import { Verification } from "./Verification";
import { SearchView } from "./SearchView";
import { Badges } from "./Badges";
import { Effects } from "./Effects";
import { News } from "./News";
import { Assistant } from "./Assistant";
import { ProfileView } from "./ProfileView";

export function KliqApp() {
  useEffect(() => {
    registerServiceWorker();
  }, []);

  const [view, setView] = useState<KliqView>("home");
  const [profile, setProfile] = useState<string>("studio155th");

  const openProfile = (username: string) => {
    setProfile(username);
    setView("profile");
  };

  return (
    <AppShell view={view} onNavigate={setView}>
      {view === "home" && <Feed />}
      {view === "reels" && <Reels />}
      {view === "kliqtube" && <KliqTube onOpenProfile={openProfile} />}
      {view === "explore" && <Explore onOpenProfile={openProfile} />}
      {view === "live" && <LiveView />}
      {view === "messages" && <Messages />}
      {view === "notifications" && <Notifications />}
      {view === "communities" && <Communities onOpenProfile={openProfile} />}
      {view === "marketplace" && <Marketplace />}
      {view === "monetize" && <Monetize onOpenProfile={openProfile} />}
      {view === "dating" && <Dating />}
      {view === "radio" && <Radio />}
      {view === "games" && <Games />}
      {view === "analytics" && <Analytics />}
      {view === "search" && <SearchView onOpenProfile={openProfile} />}
      {view === "events" && <Events />}
      {view === "jobs" && <Jobs />}
      {view === "polls" && <Polls />}
      {view === "effects" && <Effects />}
      {view === "badges" && <Badges />}
      {view === "verify" && <Verification />}
      {view === "news" && <News />}
      {view === "profile" && (
        <ProfileView username={profile} onBack={() => setView("home")} onPostChange={() => {}} />
      )}
      <Assistant />
      <InstallPrompt />
    </AppShell>
  );
}
