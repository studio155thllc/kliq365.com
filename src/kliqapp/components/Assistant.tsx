import { useEffect, useRef, useState } from "react";
import { Send, Sparkles, X } from "lucide-react";
import type { KliqAssistantMessage } from "../types";
import { kliqApi } from "../api";

const SUGGESTIONS = [
  "Write a caption for a sunset reel",
  "Which hashtags should I use?",
  "When should I post this week?",
  "How do I grow to 20k followers?",
];

export function Assistant() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<KliqAssistantMessage[]>([
    {
      id: "a0",
      role: "assistant",
      text: "Hey — I'm your Kliq assistant. Ask me for captions, hashtags, posting times or growth ideas.",
    },
  ]);
  const [text, setText] = useState("");
  const [thinking, setThinking] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length, thinking]);

  const ask = async (value: string) => {
    const trimmed = value.trim();
    if (!trimmed || thinking) return;
    const next: KliqAssistantMessage[] = [
      ...messages,
      { id: `u-${Date.now()}`, role: "user", text: trimmed },
    ];
    setMessages(next);
    setText("");
    setThinking(true);
    try {
      const reply = await kliqApi.askAssistant(next);
      setMessages((prev) => [...prev, { id: `a-${Date.now()}`, role: "assistant", text: reply }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { id: `e-${Date.now()}`, role: "assistant", text: "I couldn't reach the assistant. Try again." },
      ]);
    } finally {
      setThinking(false);
    }
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="brand-gradient fixed bottom-20 right-4 z-30 flex items-center gap-2 rounded-full px-4 py-3 text-sm font-semibold text-primary-foreground shadow-lg md:bottom-6"
        aria-label="Open Kliq assistant"
      >
        <Sparkles className="h-4 w-4" /> Assistant
      </button>
    );
  }

  return (
    <div className="fixed bottom-20 right-4 z-30 flex h-[28rem] w-[min(22rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl md:bottom-6">
      <div className="flex items-center justify-between border-b border-border p-3">
        <p className="flex items-center gap-2 text-sm font-semibold text-card-foreground">
          <Sparkles className="h-4 w-4 text-primary" /> Kliq Assistant
        </p>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-full p-1 text-muted-foreground hover:bg-muted"
          aria-label="Close assistant"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-3">
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <p
              className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${
                m.role === "user"
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-foreground"
              }`}
            >
              {m.text}
            </p>
          </div>
        ))}
        {thinking && <p className="text-xs text-muted-foreground">Thinking…</p>}
        {messages.length === 1 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => void ask(s)}
                className="rounded-full border border-border px-2.5 py-1 text-[11px] text-muted-foreground hover:border-primary hover:text-primary"
              >
                {s}
              </button>
            ))}
          </div>
        )}
        <div ref={endRef} />
      </div>

      <div className="flex items-center gap-2 border-t border-border p-3">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") void ask(text);
          }}
          placeholder="Ask the assistant…"
          className="flex-1 rounded-full border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
        />
        <button
          type="button"
          onClick={() => void ask(text)}
          disabled={!text.trim() || thinking}
          className="rounded-full bg-primary p-2 text-primary-foreground disabled:opacity-40"
          aria-label="Send to assistant"
        >
          <Send className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
