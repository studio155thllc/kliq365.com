import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AtSign, Bell, BellRing, Heart, MessageCircle, Radio, UserPlus } from "lucide-react";
import { toast } from "sonner";
import type { KliqNotification, KliqNotificationType } from "../types";
import { kliqApi } from "../api";
import { Avatar } from "./Avatar";
import { timeAgo } from "../lib/time";

export const NOTIFS_KEY = ["kliq365", "notifications"];

const ICONS: Record<KliqNotificationType, typeof Heart> = {
  like: Heart,
  comment: MessageCircle,
  follow: UserPlus,
  mention: AtSign,
  live: Radio,
};

export function useUnreadNotifications() {
  const { data } = useQuery({ queryKey: NOTIFS_KEY, queryFn: () => kliqApi.getNotifications() });
  return (data ?? []).filter((n) => !n.read).length;
}

/** Browser push notifications (Web Push). Works standalone — no vendor SDK. */
function PushToggle() {
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("default");

  useEffect(() => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      setPermission("unsupported");
      return;
    }
    setPermission(Notification.permission);
  }, []);

  const enable = async () => {
    if (permission === "unsupported") return;
    const result = await Notification.requestPermission();
    setPermission(result);
    if (result !== "granted") {
      toast.error("Push notifications were blocked in your browser settings.");
      return;
    }
    try {
      const reg = await navigator.serviceWorker?.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      if (sub) await kliqApi.registerPushSubscription(sub.toJSON());
    } catch {
      void 0;
    }
    new Notification("Kliq365", { body: "Push notifications are on. You won't miss a thing." });
    toast.success("Push notifications enabled");
  };

  if (permission === "unsupported") return null;

  return (
    <button
      type="button"
      onClick={() => void enable()}
      disabled={permission === "granted"}
      className="flex items-center gap-2 rounded-full border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground disabled:opacity-60"
    >
      {permission === "granted" ? <BellRing className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
      {permission === "granted" ? "Push on" : "Enable push"}
    </button>
  );
}

export function Notifications() {
  const queryClient = useQueryClient();
  const { data: notifications, isPending } = useQuery({
    queryKey: NOTIFS_KEY,
    queryFn: () => kliqApi.getNotifications(),
  });

  const markAll = async () => {
    await kliqApi.markAllNotificationsRead();
    queryClient.setQueryData<KliqNotification[]>(NOTIFS_KEY, (prev) =>
      (prev ?? []).map((n) => ({ ...n, read: true })),
    );
  };

  return (
    <div className="mx-auto w-full max-w-xl">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h1 className="font-display text-xl font-bold text-foreground">Notifications</h1>
        <div className="flex items-center gap-2">
          <PushToggle />
          <button
            type="button"
            onClick={() => void markAll()}
            className="rounded-full border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            Mark all read
          </button>
        </div>
      </div>

      <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
        {isPending && [0, 1, 2].map((i) => <div key={i} className="h-16 animate-pulse bg-muted/40" />)}
        {notifications?.map((n) => {
          const Icon = ICONS[n.type];
          return (
            <div
              key={n.id}
              className={`flex items-center gap-3 p-4 ${n.read ? "" : "bg-primary/5"}`}
            >
              <span className="relative">
                <Avatar user={n.actor} size={40} />
                <span className="absolute -bottom-1 -right-1 rounded-full border-2 border-card bg-secondary p-1">
                  <Icon className="h-3 w-3 text-primary" />
                </span>
              </span>
              <p className="min-w-0 flex-1 text-sm text-card-foreground">
                <span className="font-semibold">{n.actor.displayName}</span> {n.text}
                <span className="ml-2 text-xs text-muted-foreground">{timeAgo(n.createdAt)}</span>
              </p>
              {!n.read && <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />}
            </div>
          );
        })}
      </div>
    </div>
  );
}
