import { isRealPhoto } from '@/lib/requirePhoto';

type Props = { url?: string | null; name: string; size?: number; className?: string };

/**
 * Renders a user's real uploaded photo. Never substitutes generated art —
 * when the photo is missing/invalid it surfaces the requirement instead.
 */
export function ProfilePhoto({ url, name, size = 40, className = '' }: Props) {
  if (!isRealPhoto(url)) {
    return (
      <span
        role="img"
        aria-label={`${name} has no profile photo`}
        title="Profile photo required"
        style={{ width: size, height: size }}
        className={`inline-flex items-center justify-center rounded-full border border-dashed border-destructive/60 text-[10px] font-medium text-destructive ${className}`}
      >
        !
      </span>
    );
  }
  return (
    <img
      src={url}
      alt={`${name} profile photo`}
      width={size}
      height={size}
      loading="lazy"
      style={{ width: size, height: size }}
      className={`rounded-full object-cover ${className}`}
    />
  );
}

export default ProfilePhoto;
