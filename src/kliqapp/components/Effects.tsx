import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Camera, CameraOff, Download, SwitchCamera } from "lucide-react";
import { toast } from "sonner";
import type { KliqEffect } from "../types";
import { kliqApi } from "../api";

export function Effects() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [active, setActive] = useState(false);
  const [facing, setFacing] = useState<"user" | "environment">("user");
  const [effectId, setEffectId] = useState("film");
  const [shot, setShot] = useState<string | null>(null);

  const { data: effects } = useQuery({
    queryKey: ["kliq365", "effects"],
    queryFn: () => kliqApi.getEffects(),
  });

  const effect: KliqEffect | undefined =
    effects?.find((e) => e.id === effectId) ?? effects?.[0];

  const stop = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setActive(false);
  };

  useEffect(() => stop, []);

  const start = async (mode: "user" | "environment" = facing) => {
    try {
      stop();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: mode },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setFacing(mode);
      setActive(true);
    } catch {
      toast.error("Camera access was blocked. Allow it in your browser settings.");
    }
  };

  const capture = () => {
    const video = videoRef.current;
    if (!video || !active) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.filter = effect?.cssFilter && effect.cssFilter !== "none" ? effect.cssFilter : "none";
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    setShot(canvas.toDataURL("image/jpeg", 0.92));
    toast.success("Shot captured");
  };

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4">
      <div>
        <h1 className="font-display text-xl font-bold text-foreground">Camera effects</h1>
        <p className="text-sm text-muted-foreground">
          Live looks for your camera — shoot, capture and post without leaving Kliq365.
        </p>
      </div>

      <div className="relative overflow-hidden rounded-3xl border border-border bg-black">
        <video
          ref={videoRef}
          playsInline
          muted
          className="aspect-[3/4] w-full object-cover sm:aspect-video"
          style={{ filter: effect?.cssFilter ?? "none" }}
        />
        {effect?.overlay && (
          <span
            className="pointer-events-none absolute inset-0"
            style={{ background: effect.overlay }}
            aria-hidden
          />
        )}
        {!active && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/70 text-center">
            <CameraOff className="h-8 w-8 text-white/70" />
            <p className="max-w-xs text-sm text-white/70">
              Turn on your camera to preview effects in real time.
            </p>
            <button
              type="button"
              onClick={() => start()}
              className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
            >
              Start camera
            </button>
          </div>
        )}
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {effects?.map((e) => (
          <button
            key={e.id}
            type="button"
            onClick={() => setEffectId(e.id)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium ${
              e.id === effectId
                ? "bg-primary text-primary-foreground"
                : "border border-border text-muted-foreground hover:text-foreground"
            }`}
          >
            {e.name}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={capture}
          disabled={!active}
          className="flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50"
        >
          <Camera className="h-4 w-4" /> Capture
        </button>
        <button
          type="button"
          onClick={() => start(facing === "user" ? "environment" : "user")}
          disabled={!active}
          className="flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-semibold text-foreground disabled:opacity-50"
        >
          <SwitchCamera className="h-4 w-4" /> Flip
        </button>
        {active && (
          <button
            type="button"
            onClick={stop}
            className="rounded-full border border-border px-4 py-2 text-sm font-semibold text-muted-foreground"
          >
            Stop
          </button>
        )}
      </div>

      {shot && (
        <div className="space-y-2 rounded-2xl border border-border bg-card p-4">
          <h2 className="font-display text-sm font-semibold text-foreground">Last shot</h2>
          <img src={shot} alt="Captured frame" className="w-full rounded-xl" />
          <a
            href={shot}
            download="kliq365-shot.jpg"
            className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-semibold text-foreground"
          >
            <Download className="h-4 w-4" /> Save
          </a>
        </div>
      )}
    </div>
  );
}
