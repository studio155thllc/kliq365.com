import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BadgeCheck,
  ChevronLeft,
  Heart,
  MapPin,
  MessageCircle,
  Send,
  Settings2,
  Sparkles,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type {
  KliqDatingPrefs,
  KliqDatingProfile,
  KliqMatch,
} from "../types";
import { kliqApi } from "../api";
import { timeAgo } from "../lib/time";

type Tab = "discover" | "matches" | "profile";

const INTEREST_SUGGESTIONS = [
  "Art",
  "Music",
  "Film",
  "Food",
  "Travel",
  "Fitness",
  "Dogs",
  "Hiking",
  "Gaming",
  "Photography",
];

export function Dating() {
  const [tab, setTab] = useState<Tab>("discover");
  const [openMatch, setOpenMatch] = useState<KliqMatch | null>(null);

  return (
    <div className="mx-auto w-full max-w-2xl space-y-5">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="font-display text-xl font-bold text-foreground">Dating</h1>
          <p className="text-sm text-muted-foreground">
            Meet people who actually share your world.
          </p>
        </div>
        <div className="flex gap-1 rounded-full border border-border p-1">
          {(
            [
              ["discover", "Discover"],
              ["matches", "Matches"],
              ["profile", "You"],
            ] as [Tab, string][]
          ).map(([t, label]) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setTab(t);
                setOpenMatch(null);
              }}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                tab === t
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {tab === "discover" && <DiscoverDeck />}
      {tab === "matches" &&
        (openMatch ? (
          <MatchChat match={openMatch} onBack={() => setOpenMatch(null)} />
        ) : (
          <MatchesList onOpen={setOpenMatch} />
        ))}
      {tab === "profile" && <DatingProfileEditor />}
    </div>
  );
}

/* ---------------- Discover deck ---------------- */

function DiscoverDeck() {
  const queryClient = useQueryClient();
  const [photoIdx, setPhotoIdx] = useState(0);
  const [lastMatch, setLastMatch] = useState<KliqMatch | null>(null);

  const { data: deck, isPending } = useQuery({
    queryKey: ["kliq365", "dating", "deck"],
    queryFn: () => kliqApi.getDatingDeck(),
  });

  const top = deck?.[0];

  const swipe = async (direction: "like" | "pass") => {
    if (!top) return;
    setPhotoIdx(0);
    try {
      const res = await kliqApi.swipeDating(top.user.id, direction);
      await queryClient.invalidateQueries({ queryKey: ["kliq365", "dating", "deck"] });
      if (res.match) {
        setLastMatch(res.match);
        queryClient.invalidateQueries({ queryKey: ["kliq365", "dating", "matches"] });
      }
    } catch {
      toast.error("Couldn't record that — try again.");
    }
  };

  if (isPending) {
    return <div className="aspect-[3/4] w-full animate-pulse rounded-3xl bg-card" />;
  }

  if (!top) {
    return (
      <div className="flex aspect-[3/4] w-full flex-col items-center justify-center gap-3 rounded-3xl border border-border bg-card text-center">
        <Sparkles className="h-8 w-8 text-primary" />
        <p className="font-medium text-foreground">You're all caught up</p>
        <p className="max-w-xs text-sm text-muted-foreground">
          New people join every day. Widen your distance or age range in the You tab
          to see more.
        </p>
      </div>
    );
  }

  const photo = top.photos[photoIdx] ?? top.photos[0];

  return (
    <div className="space-y-4">
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-3xl border border-border bg-card">
        {photo ? (
          <img
            src={photo}
            alt={`${top.user.displayName}'s photo`}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-muted font-display text-6xl font-bold text-muted-foreground">
            {top.user.displayName.charAt(0)}
          </div>
        )}

        {/* photo pager */}
        {top.photos.length > 1 && (
          <div className="absolute inset-x-3 top-3 flex gap-1.5">
            {top.photos.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Photo ${i + 1}`}
                onClick={() => setPhotoIdx(i)}
                className={`h-1 flex-1 rounded-full ${
                  i === photoIdx ? "bg-on-media" : "bg-on-media/40"
                }`}
              />
            ))}
          </div>
        )}

        <div className="media-scrim pointer-events-none absolute inset-x-0 bottom-0 h-2/5" />

        <div className="absolute inset-x-0 bottom-0 space-y-2 p-5">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-2xl font-bold text-on-media">
              {top.user.displayName}, {top.age}
            </h2>
            {top.verified && <BadgeCheck className="h-5 w-5 text-primary" />}
            {typeof top.compatibilityPct === "number" && (
              <span className="ml-auto rounded-full bg-primary px-2.5 py-1 text-xs font-bold text-primary-foreground">
                {top.compatibilityPct}% match
              </span>
            )}
          </div>
          <p className="text-on-media flex items-center gap-1 text-sm opacity-80">
            <MapPin className="h-3.5 w-3.5" /> {top.location} · {top.distanceMiles} mi away ·{" "}
            {top.lookingFor}
          </p>
          <p className="text-on-media text-sm opacity-90">{top.bio}</p>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {top.interests.map((i) => (
              <span
                key={i}
                className="border-on-media text-on-media rounded-full border px-2.5 py-0.5 text-xs opacity-90"
              >
                {i}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center gap-6">
        <button
          type="button"
          aria-label="Pass"
          onClick={() => swipe("pass")}
          className="flex h-14 w-14 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-transform hover:scale-105 hover:text-foreground"
        >
          <X className="h-7 w-7" />
        </button>
        <button
          type="button"
          aria-label="Like"
          onClick={() => swipe("like")}
          className="brand-gradient flex h-16 w-16 items-center justify-center rounded-full text-primary-foreground shadow-lg transition-transform hover:scale-105"
        >
          <Heart className="h-8 w-8 fill-current" />
        </button>
      </div>

      {lastMatch && <MatchCelebration match={lastMatch} onClose={() => setLastMatch(null)} />}
    </div>
  );
}

function MatchCelebration({ match, onClose }: { match: KliqMatch; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-background/90 p-6 backdrop-blur">
      <div className="w-full max-w-sm space-y-5 rounded-3xl border border-border bg-card p-8 text-center">
        <p className="brand-gradient bg-clip-text font-display text-4xl font-bold text-transparent">
          It's a match
        </p>
        <p className="text-sm text-muted-foreground">
          You and {match.user.displayName} liked each other.
        </p>
        {match.photoUrl && (
          <img
            src={match.photoUrl}
            alt={match.user.displayName}
            className="mx-auto h-28 w-28 rounded-full border-2 border-primary object-cover"
          />
        )}
        <button
          type="button"
          onClick={onClose}
          className="brand-gradient w-full rounded-full py-3 text-sm font-semibold text-primary-foreground"
        >
          Keep swiping
        </button>
      </div>
    </div>
  );
}

/* ---------------- Matches + chat ---------------- */

function MatchesList({ onOpen }: { onOpen: (m: KliqMatch) => void }) {
  const { data: matches, isPending } = useQuery({
    queryKey: ["kliq365", "dating", "matches"],
    queryFn: () => kliqApi.getMatches(),
  });

  if (isPending) {
    return (
      <div className="space-y-2">
        {[0, 1].map((i) => (
          <div key={i} className="h-16 animate-pulse rounded-2xl bg-card" />
        ))}
      </div>
    );
  }

  if (!matches?.length) {
    return (
      <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
        No matches yet — your likes will show up here when it's mutual.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {matches.map((m) => (
        <button
          key={m.id}
          type="button"
          onClick={() => onOpen(m)}
          className="flex w-full items-center gap-3 rounded-2xl border border-border bg-card p-3 text-left transition-colors hover:bg-muted"
        >
          {m.photoUrl ? (
            <img
              src={m.photoUrl}
              alt={m.user.displayName}
              className="h-12 w-12 rounded-full object-cover"
            />
          ) : (
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted font-semibold text-muted-foreground">
              {m.user.displayName.charAt(0)}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-sm font-semibold text-foreground">
                {m.user.displayName}
              </span>
              {m.user.verified && <BadgeCheck className="h-4 w-4 shrink-0 text-primary" />}
            </div>
            <p className="truncate text-xs text-muted-foreground">
              {m.lastMessage ?? `Matched ${timeAgo(m.matchedAt)}`}
            </p>
          </div>
          {m.unreadCount > 0 && (
            <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground">
              {m.unreadCount}
            </span>
          )}
          <MessageCircle className="h-4 w-4 shrink-0 text-muted-foreground" />
        </button>
      ))}
    </div>
  );
}

function MatchChat({ match, onBack }: { match: KliqMatch; onBack: () => void }) {
  const queryClient = useQueryClient();
  const [text, setText] = useState("");

  const { data: messages } = useQuery({
    queryKey: ["kliq365", "dating", "match", match.id, "messages"],
    queryFn: () => kliqApi.getMatchMessages(match.id),
    refetchInterval: 4000,
  });

  const send = async () => {
    const value = text.trim();
    if (!value) return;
    setText("");
    try {
      await kliqApi.sendMatchMessage(match.id, value);
      queryClient.invalidateQueries({
        queryKey: ["kliq365", "dating", "match", match.id, "messages"],
      });
    } catch {
      toast.error("Message didn't send — try again.");
      setText(value);
    }
  };

  return (
    <div className="flex h-[32rem] flex-col overflow-hidden rounded-2xl border border-border bg-card">
      <div className="flex items-center gap-3 border-b border-border p-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to matches"
          className="rounded-full p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-foreground">{match.user.displayName}</span>
          {match.user.verified && <BadgeCheck className="h-4 w-4 text-primary" />}
        </div>
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto p-4">
        {messages?.map((m) => (
          <div key={m.id} className={`flex ${m.mine ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[75%] rounded-2xl px-3.5 py-2 text-sm ${
                m.mine
                  ? "brand-gradient text-primary-foreground"
                  : "bg-muted text-foreground"
              }`}
            >
              {m.text}
            </div>
          </div>
        ))}
        {!messages?.length && (
          <p className="pt-10 text-center text-sm text-muted-foreground">
            You matched {timeAgo(match.matchedAt)} — say hi first.
          </p>
        )}
      </div>

      <div className="flex items-center gap-2 border-t border-border p-3">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
          placeholder={`Message ${match.user.displayName}…`}
          className="flex-1 rounded-full border border-border bg-background px-4 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-primary"
        />
        <button
          type="button"
          onClick={send}
          aria-label="Send"
          className="brand-gradient rounded-full p-2.5 text-primary-foreground"
        >
          <Send className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

/* ---------------- Dating profile + prefs ---------------- */

function DatingProfileEditor() {
  const queryClient = useQueryClient();
  const { data: profile } = useQuery({
    queryKey: ["kliq365", "dating", "profile"],
    queryFn: () => kliqApi.getMyDatingProfile(),
  });
  const { data: prefs } = useQuery({
    queryKey: ["kliq365", "dating", "prefs"],
    queryFn: () => kliqApi.getDatingPrefs(),
  });

  const [age, setAge] = useState(profile?.age ?? 28);
  const [location, setLocation] = useState(profile?.location ?? "");
  const [bio, setBio] = useState(profile?.bio ?? "");
  const [lookingFor, setLookingFor] = useState(profile?.lookingFor ?? "Long-term");
  const [interests, setInterests] = useState<string[]>(profile?.interests ?? []);
  const [minAge, setMinAge] = useState(prefs?.minAge ?? 24);
  const [maxAge, setMaxAge] = useState(prefs?.maxAge ?? 34);
  const [maxDistance, setMaxDistance] = useState(prefs?.maxDistanceMiles ?? 25);
  const [showMe, setShowMe] = useState<KliqDatingPrefs["showMe"]>(prefs?.showMe ?? "everyone");
  const [saving, setSaving] = useState(false);

  const toggleInterest = (i: string) =>
    setInterests((prev) =>
      prev.includes(i) ? prev.filter((x) => x !== i) : prev.length < 6 ? [...prev, i] : prev,
    );

  const save = async () => {
    setSaving(true);
    try {
      await kliqApi.saveDatingProfile({
        age,
        location,
        bio,
        interests,
        lookingFor,
        prefs: { minAge, maxAge, maxDistanceMiles: maxDistance, showMe },
      });
      queryClient.invalidateQueries({ queryKey: ["kliq365", "dating"] });
      toast.success(profile ? "Dating profile updated" : "Dating profile created — you're live");
    } catch {
      toast.error("Couldn't save — try again.");
    } finally {
      setSaving(false);
    }
  };

  const input =
    "w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-primary";

  return (
    <div className="space-y-5 rounded-2xl border border-border bg-card p-5">
      <div className="flex items-center gap-2">
        <Settings2 className="h-4 w-4 text-primary" />
        <h2 className="text-sm font-semibold text-foreground">Your dating profile</h2>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1.5">
          <span className="text-xs font-medium text-muted-foreground">Age</span>
          <input
            type="number"
            min={18}
            max={99}
            value={age}
            onChange={(e) => setAge(Number(e.target.value))}
            className={input}
          />
        </label>
        <label className="space-y-1.5">
          <span className="text-xs font-medium text-muted-foreground">Location</span>
          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="City, State"
            className={input}
          />
        </label>
      </div>

      <label className="block space-y-1.5">
        <span className="text-xs font-medium text-muted-foreground">Bio</span>
        <textarea
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          rows={3}
          maxLength={300}
          placeholder="Three things you love. One thing you're looking for."
          className={`${input} resize-none`}
        />
      </label>

      <div className="space-y-1.5">
        <span className="text-xs font-medium text-muted-foreground">Interests (up to 6)</span>
        <div className="flex flex-wrap gap-1.5">
          {INTEREST_SUGGESTIONS.map((i) => (
            <button
              key={i}
              type="button"
              onClick={() => toggleInterest(i)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                interests.includes(i)
                  ? "bg-primary text-primary-foreground"
                  : "border border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {i}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <label className="space-y-1.5">
          <span className="text-xs font-medium text-muted-foreground">
            Age range: {minAge}–{maxAge}
          </span>
          <input
            type="range"
            min={18}
            max={60}
            value={minAge}
            onChange={(e) => setMinAge(Math.min(Number(e.target.value), maxAge))}
            className="w-full accent-primary"
          />
          <input
            type="range"
            min={18}
            max={80}
            value={maxAge}
            onChange={(e) => setMaxAge(Math.max(Number(e.target.value), minAge))}
            className="w-full accent-primary"
          />
        </label>
        <label className="space-y-1.5">
          <span className="text-xs font-medium text-muted-foreground">
            Max distance: {maxDistance} mi
          </span>
          <input
            type="range"
            min={1}
            max={100}
            value={maxDistance}
            onChange={(e) => setMaxDistance(Number(e.target.value))}
            className="w-full accent-primary"
          />
        </label>
        <label className="space-y-1.5">
          <span className="text-xs font-medium text-muted-foreground">Show me</span>
          <select
            value={showMe}
            onChange={(e) => setShowMe(e.target.value as KliqDatingPrefs["showMe"])}
            className={input}
          >
            <option value="everyone">Everyone</option>
            <option value="women">Women</option>
            <option value="men">Men</option>
          </select>
        </label>
      </div>

      <label className="block space-y-1.5">
        <span className="text-xs font-medium text-muted-foreground">Looking for</span>
        <select value={lookingFor} onChange={(e) => setLookingFor(e.target.value)} className={input}>
          <option>Long-term</option>
          <option>Something real</option>
          <option>See where it goes</option>
          <option>New friends</option>
        </select>
      </label>

      <button
        type="button"
        onClick={save}
        disabled={saving || !location.trim() || !bio.trim()}
        className="brand-gradient w-full rounded-full py-3 text-sm font-semibold text-primary-foreground disabled:opacity-50"
      >
        {saving ? "Saving…" : profile ? "Save changes" : "Create dating profile"}
      </button>
    </div>
  );
}
