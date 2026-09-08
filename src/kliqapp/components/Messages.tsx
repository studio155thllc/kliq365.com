import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Send, Users } from "lucide-react";
import type { KliqConversation, KliqMessage } from "../types";
import { kliqApi } from "../api";
import { Avatar } from "./Avatar";
import { timeAgo } from "../lib/time";

const CONVOS_KEY = ["kliq365", "conversations"];

function convoTitle(c: KliqConversation) {
  return c.title ?? c.participants.map((p) => p.displayName).join(", ");
}

export function Messages() {
  const queryClient = useQueryClient();
  const [openId, setOpenId] = useState<string | null>(null);
  const { data: conversations, isPending } = useQuery({
    queryKey: CONVOS_KEY,
    queryFn: () => kliqApi.getConversations(),
  });

  const open = (c: KliqConversation) => {
    setOpenId(c.id);
    void kliqApi.markConversationRead(c.id);
    queryClient.setQueryData<KliqConversation[]>(CONVOS_KEY, (prev) =>
      (prev ?? []).map((x) => (x.id === c.id ? { ...x, unreadCount: 0 } : x)),
    );
  };

  const active = conversations?.find((c) => c.id === openId);

  if (active) {
    return <Thread conversation={active} onBack={() => setOpenId(null)} />;
  }

  return (
    <div className="mx-auto w-full max-w-xl">
      <h1 className="mb-3 font-display text-xl font-bold text-foreground">Messages</h1>
      <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
        {isPending &&
          [0, 1, 2].map((i) => <div key={i} className="h-20 animate-pulse bg-muted/40" />)}
        {conversations?.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => open(c)}
            className="flex w-full items-center gap-3 p-4 text-left transition-colors hover:bg-muted/50"
          >
            <span className="relative">
              <Avatar user={c.participants[0]!} size={44} />
              {c.isGroup && (
                <span className="absolute -bottom-1 -right-1 rounded-full border-2 border-card bg-secondary p-0.5">
                  <Users className="h-3 w-3 text-foreground" />
                </span>
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center justify-between gap-2">
                <span className="truncate font-semibold text-card-foreground">{convoTitle(c)}</span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {timeAgo(c.lastMessageAt)}
                </span>
              </span>
              <span className="mt-0.5 block truncate text-sm text-muted-foreground">
                {c.lastMessage}
              </span>
            </span>
            {c.unreadCount > 0 && (
              <span className="ml-1 rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">
                {c.unreadCount}
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

function Thread({
  conversation,
  onBack,
}: {
  conversation: KliqConversation;
  onBack: () => void;
}) {
  const queryClient = useQueryClient();
  const key = ["kliq365", "messages", conversation.id];
  const [text, setText] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  const { data: messages } = useQuery({
    queryKey: key,
    queryFn: () => kliqApi.getMessages(conversation.id),
  });

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages?.length]);

  const send = async () => {
    const value = text.trim();
    if (!value) return;
    setText("");
    const msg = await kliqApi.sendMessage(conversation.id, value);
    queryClient.setQueryData<KliqMessage[]>(key, (prev) => [...(prev ?? []), msg]);
    queryClient.invalidateQueries({ queryKey: CONVOS_KEY });
  };

  return (
    <div className="mx-auto flex h-[calc(100vh-9rem)] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-border bg-card">
      <div className="flex items-center gap-3 border-b border-border p-3">
        <button
          type="button"
          onClick={onBack}
          className="rounded-full p-1.5 text-muted-foreground hover:bg-muted"
          aria-label="Back to conversations"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <Avatar user={conversation.participants[0]!} size={34} />
        <span className="truncate font-semibold text-card-foreground">
          {convoTitle(conversation)}
        </span>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {messages?.map((m) => (
          <div key={m.id} className={`flex ${m.mine ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[75%] rounded-2xl px-3.5 py-2 text-sm ${
                m.mine
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-foreground"
              }`}
            >
              {!m.mine && conversation.isGroup && (
                <p className="mb-0.5 text-xs font-semibold opacity-70">{m.author.displayName}</p>
              )}
              {m.text}
              <span className="mt-1 block text-[10px] opacity-60">{timeAgo(m.createdAt)}</span>
            </div>
          </div>
        ))}
        <div ref={endRef} />
      </div>

      <div className="flex items-center gap-2 border-t border-border p-3">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") void send();
          }}
          placeholder="Message…"
          className="flex-1 rounded-full border border-border bg-background px-4 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        />
        <button
          type="button"
          onClick={() => void send()}
          disabled={!text.trim()}
          className="rounded-full bg-primary p-2.5 text-primary-foreground disabled:opacity-40"
          aria-label="Send message"
        >
          <Send className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
