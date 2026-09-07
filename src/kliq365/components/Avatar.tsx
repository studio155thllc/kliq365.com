import type { KliqUser } from "../types";

/**
 * Circular user avatar. Renders the user's image when available, otherwise a
 * neutral initial. (Scaffold implementation — safe to replace with the
 * Lovable-generated Avatar.)
 */
export function Avatar({
  user,
  size = 40,
}: {
  user: KliqUser;
  size?: number;
}) {
  const label = user.displayName || user.username || "?";
  const initial = label.trim().charAt(0).toUpperCase() || "?";
  const dimensions = { width: size, height: size } as const;

  if (user.avatarUrl) {
    return (
      <img
        src={user.avatarUrl}
        alt={label}
        width={size}
        height={size}
        loading="lazy"
        className="rounded-full object-cover"
        style={dimensions}
      />
    );
  }

  return (
    <span
      className="flex items-center justify-center rounded-full bg-muted font-semibold text-muted-foreground"
      style={{ ...dimensions, fontSize: Math.round(size * 0.4) }}
      aria-hidden="true"
    >
      {initial}
    </span>
  );
}

export default Avatar;
