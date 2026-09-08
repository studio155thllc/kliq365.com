import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Eye, Radio, Send } from "lucide-react";
import { toast } from "sonner";
import type { KliqLiveChatMessage, KliqLiveStream } from "../types";
import { kliqApi } from "../api";
import { Avatar } from "./Avatar";
import { compact, timeAgo } from "../lib/time";

export function LiveView() {
  const [activeId, setActiveId] = useState<string | null>(null);
  const { data: streams, isPending } = useQuery({
    queryKey: ["kliq365", "live"],
    queryFn: () => kliqApi.getStreams(),
  });

  const active = streams?.find((s) => s.id === activeId);
  if (active) return <StreamRoom stream={active} onBack={() => setActiveId(null)} />;

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-xl font-bold text-foreground">Live now</h1>
        <button
          type="button"
          onClick={() => toast.info("Go Live uses your camera — connect your stream key in settings.")}
          className="flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
        >
          <Radio className="h-4 w-4" /> Go live
        </button>
      </div>

      {isPending && (
        <div className="grid gap-4 sm:grid-cols-2">
          {[0, 1].map((i) => (
            <div key={i} className="aspect-video animate-pulse rounded-2xl bg-card" />
          ))}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {streams?.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setActiveId(s.id)}
            className="overflow-hidden rounded-2xl border border-border bg-card text-left transition-colors hover:border-primary"
          >
            <span className="relative block">
              <img
                src={s.thumbnailUrl}
                alt={s.title}
                loading="lazy"
                className="aspect-video w-full object-cover"
              />
              <span className="absolute left-3 top-3 rounded-full bg-destructive px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">
                Live
              </span>
              <span className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-[11px] text-white">
                <Eye className="h-3 w-3" /> {compact(s.viewers)}
              </span>
            </span>
            <span className="block p-3">
              <span className="flex items-center gap-2">
                <Avatar user={s.host} size={28} />
                <span className="truncate text-sm font-semibold text-card-foreground">{s.title}</span>
              </span>
              <span className="mt-1 block text-xs text-muted-foreground">
                {s.host.displayName} · {s.category} · started {timeAgo(s.startedAt)} ago
              </span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function StreamRoom({ stream, onBack }: { stream: KliqLiveStream; onBack: () => void }) {
  const queryClient = useQueryClient();
  const key = ["kliq365", "live-chat", stream.id];
  const [text, setText] = useState("");
  const { data: chat } = useQuery({ queryKey: key, queryFn: () => kliqApi.getLiveChat(stream.id) });

  const send = async () => {
    const value = text.trim();
    if (!value) return;
    setText("");
    const msg = await kliqApi.sendLiveChat(stream.id, value);
    queryClient.setQueryData<KliqLiveChatMessage[]>(key, (prev) => [...(prev ?? []), msg]);
  };

  return (
    <div className="mx-auto w-full max-w-4xl space-y-3">
      <button
        type="button"
        onClick={onBack}
        className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> All live streams
      </button>

      <div className="grid gap-4 lg:grid-cols-[1fr_20rem]">
        <div className="overflow-hidden rounded-2xl border border-border bg-black">
          <div className="relative">
            <img src={stream.thumbnailUrl} alt={stream.title} className="aspect-video w-full object-cover" />
            <span className="absolute left-3 top-3 rounded-full bg-destructive px-2 py-0.5 text-[11px] font-bold uppercase text-white">
              Live
            </span>
            <span className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-[11px] text-white">
              <Eye className="h-3 w-3" /> {compact(stream.viewers)} watching
            </span>
          </div>
          <div className="bg-card p-4">
            <h2 className="font-display text-lg font-bold text-card-foreground">{stream.title}</h2>
            <div className="mt-2 flex items-center gap-2">
              <Avatar user={stream.host} size={32} />
              <span className="text-sm text-muted-foreground">
                {stream.host.displayName} · {stream.category}
              </span>
            </div>
          </div>
        </div>

        <div className="flex h-[28rem] flex-col overflow-hidden rounded-2xl border border-border bg-card">
          <p className="border-b border-border p-3 text-sm font-semibold text-card-foreground">
            Live chat
          </p>
          <div className="flex-1 space-y-2 overflow-y-auto p-3">
            {chat?.map((m) => (
              <p key={m.id} className="text-sm text-card-foreground">
                <span className="font-semibold text-primary">{m.author.displayName}</span>{" "}
                {m.text}
              </p>
            ))}
          </div>
          <div className="flex items-center gap-2 border-t border-border p-3">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") void send();
              }}
              placeholder="Say something…"
              className="flex-1 rounded-full border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
            <button
              type="button"
              onClick={() => void send()}
              disabled={!text.trim()}
              className="rounded-full bg-primary p-2 text-primary-foreground disabled:opacity-40"
              aria-label="Send chat message"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
