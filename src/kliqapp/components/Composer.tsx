import { useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { toast } from "sonner";
import type { KliqPost } from "../types";
import { kliqApi } from "../api";

export function Composer({ onPosted }: { onPosted: (post: KliqPost) => void }) {
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [posting, setPosting] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const pickFile = (f: File | null) => {
    if (preview) URL.revokeObjectURL(preview);
    setFile(f);
    setPreview(f ? URL.createObjectURL(f) : null);
  };

  const submit = async () => {
    if ((!text.trim() && !file) || posting) return;
    setPosting(true);
    try {
      // AI moderation runs before anything is published.
      const check = await kliqApi.moderateText(text.trim());
      if (!check.allowed) {
        toast.error(check.reason ?? "This post breaks the community guidelines.");
        return;
      }
      if (check.severity === "warn" && check.reason) toast.warning(check.reason);
      const post = await kliqApi.createPost({ text: text.trim(), mediaFile: file });
      onPosted(post);
      setText("");
      pickFile(null);
    } catch {
      toast.error("Couldn't publish your post — please try again.");
    } finally {
      setPosting(false);
    }
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="What's happening on Kliq365?"
        rows={3}
        maxLength={2000}
        className="w-full resize-none bg-transparent text-[15px] text-card-foreground placeholder:text-muted-foreground focus:outline-none"
      />

      {preview && (
        <div className="relative mt-2 overflow-hidden rounded-xl border border-border">
          {file?.type.startsWith("video") ? (
            <video src={preview} controls className="max-h-72 w-full bg-black object-contain" />
          ) : (
            <img src={preview} alt="Post attachment preview" className="max-h-72 w-full object-cover" />
          )}
          <button
            onClick={() => pickFile(null)}
            className="absolute right-2 top-2 rounded-full bg-black/60 p-1.5 text-white transition-colors hover:bg-black/80"
            aria-label="Remove attachment"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
        <button
          onClick={() => fileInput.current?.click()}
          className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-accent transition-colors hover:bg-muted"
        >
          <ImagePlus className="h-4.5 w-4.5" />
          Photo / Video
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="image/*,video/*"
          className="hidden"
          onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
        />
        <button
          onClick={submit}
          disabled={(!text.trim() && !file) || posting}
          className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground transition-opacity disabled:opacity-40"
        >
          {posting ? "Posting…" : "Post"}
        </button>
      </div>
    </div>
  );
}
