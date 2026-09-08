import type { KliqUser } from "../types";

export function Avatar({ user, size = 40 }: { user: KliqUser; size?: number }) {
  const initials = user.displayName
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  if (user.avatarUrl) {
    return (
      <img
        src={user.avatarUrl}
        alt={`${user.displayName}'s avatar`}
        width={size}
        height={size}
        className="rounded-full object-cover ring-1 ring-border"
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <div
      className="brand-gradient flex items-center justify-center rounded-full font-display font-semibold text-primary-foreground"
      style={{ width: size, height: size, fontSize: size * 0.38 }}
      aria-label={`${user.displayName}'s avatar`}
    >
      {initials}
    </div>
  );
}
