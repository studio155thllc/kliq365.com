import type { ReactNode } from "react";
import {
  BarChart3,
  Bell,
  Compass,
  Gamepad2,
  Heart,
  PlaySquare,
  Home,
  MessageCircle,
  Radio,
  RadioTower,
  Users,
  Coins,
  ShoppingBag,
  Sparkles,
  User,
  CalendarDays,
  Briefcase,
  BarChartHorizontal,
  ShieldCheck,
  Search,
  Trophy,
  Wand2,
  Megaphone,
} from "lucide-react";
import { toast } from "sonner";
import { isLiveBackend } from "../api";
import { ThemeToggle } from "./ThemeToggle";
import { useUnreadNotifications } from "./Notifications";

export type KliqView =
  | "home"
  | "reels"
  | "kliqtube"
  | "explore"
  | "live"
  | "messages"
  | "notifications"
  | "communities"
  | "marketplace"
  | "monetize"
  | "dating"
  | "radio"
  | "games"
  | "analytics"
  | "events"
  | "jobs"
  | "polls"
  | "verify"
  | "search"
  | "badges"
  | "effects"
  | "news"
  | "profile";

const NAV: { icon: typeof Home; label: string; view: KliqView | null }[] = [
  { icon: Home, label: "Home", view: "home" },
  { icon: Sparkles, label: "Reels", view: "reels" },
  { icon: PlaySquare, label: "KliqTube", view: "kliqtube" },
  { icon: Compass, label: "Explore", view: "explore" },
  { icon: Radio, label: "Live", view: "live" },
  { icon: MessageCircle, label: "Messages", view: "messages" },
  { icon: Bell, label: "Notifications", view: "notifications" },
  { icon: Users, label: "Kliqs", view: "communities" },
  { icon: ShoppingBag, label: "Marketplace", view: "marketplace" },
  { icon: Coins, label: "Earn", view: "monetize" },
  { icon: Heart, label: "Dating", view: "dating" },
  { icon: RadioTower, label: "Radio", view: "radio" },
  { icon: Gamepad2, label: "Games", view: "games" },
  { icon: Search, label: "Search", view: "search" },
  { icon: CalendarDays, label: "Events", view: "events" },
  { icon: Briefcase, label: "Jobs", view: "jobs" },
  { icon: BarChartHorizontal, label: "Polls & Q&A", view: "polls" },
  { icon: Wand2, label: "Effects", view: "effects" },
  { icon: Trophy, label: "Badges", view: "badges" },
  { icon: ShieldCheck, label: "Verification", view: "verify" },
  { icon: Megaphone, label: "News", view: "news" },
  { icon: BarChart3, label: "Analytics", view: "analytics" },
  { icon: User, label: "Profile", view: "profile" },
];

const MOBILE_NAV: KliqView[] = ["home", "reels", "search", "messages", "notifications"];

export function AppShell({
  children,
  view,
  onNavigate,
}: {
  children: ReactNode;
  view: KliqView;
  onNavigate: (view: KliqView) => void;
}) {
  const unread = useUnreadNotifications();

  const go = (item: { label: string; view: KliqView | null }) => {
    if (!item.view) {
      toast.info(`${item.label} is coming to Kliq365 soon.`);
      return;
    }
    onNavigate(item.view);
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-20 border-b border-border bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <button
            type="button"
            onClick={() => onNavigate("home")}
            className="brand-gradient bg-clip-text font-display text-xl font-bold text-transparent"
          >
            KLIQ365
          </button>
          <div className="flex items-center gap-2">
            {!isLiveBackend && (
              <span className="hidden rounded-full border border-border px-3 py-1 text-xs text-muted-foreground sm:inline">
                Preview · demo data
              </span>
            )}
            <ThemeToggle />
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-6xl gap-6 px-4 py-6">
        <nav className="sticky top-20 hidden h-fit w-56 shrink-0 space-y-1 md:block" aria-label="Main">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = item.view === view;
            return (
              <button
                key={item.label}
                onClick={() => go(item)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                  active
                    ? "bg-primary/15 text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Icon className="h-5 w-5" />
                {item.label}
                {item.view === "notifications" && unread > 0 && (
                  <span className="ml-auto rounded-full bg-primary px-1.5 text-xs font-semibold text-primary-foreground">
                    {unread}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <main className="min-w-0 flex-1 pb-24 md:pb-6">{children}</main>
      </div>

      {/* Mobile bottom nav */}
      <nav
        className="fixed inset-x-0 bottom-0 z-20 flex justify-around border-t border-border bg-background/90 py-2 backdrop-blur md:hidden"
        aria-label="Main mobile"
      >
        {MOBILE_NAV.map((v) => {
          const item = NAV.find((n) => n.view === v)!;
          const Icon = item.icon;
          return (
            <button
              key={v}
              onClick={() => onNavigate(v)}
              className={`relative rounded-full p-2.5 ${
                view === v ? "text-primary" : "text-muted-foreground"
              }`}
              aria-label={item.label}
            >
              <Icon className="h-6 w-6" />
              {v === "notifications" && unread > 0 && (
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-primary" />
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
