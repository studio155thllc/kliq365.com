import { Link } from 'react-router-dom';
import { UserPlus, MessageCircle } from 'lucide-react';
import { blobDisplayUrl } from '@/utils/blobDisplayUrl';
import InviteFriendsButton from '@/components/InviteFriendsButton';

/**
 * Facebook-style “People you may know” — follow + message from directory users.
 */
export default function PeopleYouMayKnow({
  people = [],
  followingUsernames = [],
  currentUsername,
  onFollow,
  onUnfollow,
  theme = {},
  darkMode = true,
  title = 'People you may know',
}) {
  const following = new Set(
    (followingUsernames || []).map((x) => String(x).toLowerCase()),
  );
  const list = (people || [])
    .filter((u) => {
      const un = (u.username || '').toLowerCase();
      if (!un) return false;
      if (currentUsername && un === String(currentUsername).toLowerCase()) return false;
      return !following.has(un);
    })
    .slice(0, 8);

  if (list.length === 0) {
    return (
      <section
        className={`rounded-3xl border p-4 mb-6 ${theme.bgCard || ''} ${theme.border || 'border-white/10'}`}
        aria-labelledby="pymk-heading"
      >
        <h2 id="pymk-heading" className={`text-sm font-semibold mb-2 ${theme.text || 'text-white'}`}>
          {title}
        </h2>
        <p className={`text-sm mb-3 ${theme.textMuted || 'text-gray-500'}`}>
          No suggestions yet. Invite friends to grow your graph — that&apos;s how the feed fills up.
        </p>
        <InviteFriendsButton username={currentUsername} dark={darkMode} />
      </section>
    );
  }

  return (
    <section
      className={`rounded-3xl border p-4 mb-6 ${theme.bgCard || ''} ${theme.border || 'border-white/10'}`}
      aria-labelledby="pymk-heading"
    >
      <div className="flex items-center justify-between gap-3 mb-3">
        <h2 id="pymk-heading" className={`text-sm font-semibold ${theme.text || 'text-white'}`}>
          {title}
        </h2>
        <InviteFriendsButton
          username={currentUsername}
          label="Invite"
          dark={darkMode}
          className="!px-3 !py-1.5 !text-xs"
        />
      </div>
      <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-1">
        {list.map((u) => {
          const un = u.username;
          const name = u.name || u.displayName || un;
          const avatar = blobDisplayUrl(u.avatar) || '/kliq365_logo.png';
          return (
            <div
              key={u.id || un}
              className={`flex-shrink-0 w-[148px] rounded-2xl border p-3 ${theme.border || 'border-white/10'} ${
                darkMode ? 'bg-white/5' : 'bg-gray-50'
              }`}
            >
              <Link to={`/user/${un}`} className="block text-center no-underline mb-2">
                <img
                  src={avatar}
                  alt=""
                  className="w-14 h-14 rounded-full object-cover mx-auto mb-2"
                />
                <p className={`text-sm font-semibold truncate ${theme.text || 'text-white'}`}>{name}</p>
                <p className={`text-xs truncate ${theme.textMuted || 'text-gray-500'}`}>@{un}</p>
              </Link>
              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={() => onFollow?.(un)}
                  className="w-full py-1.5 rounded-lg text-xs font-semibold text-white flex items-center justify-center gap-1"
                  style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
                >
                  <UserPlus className="w-3 h-3" />
                  Follow
                </button>
                <Link
                  to={`/messages/${un}`}
                  className={`w-full py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 no-underline ${
                    darkMode ? 'bg-white/10 text-white' : 'bg-gray-200 text-gray-800'
                  }`}
                >
                  <MessageCircle className="w-3 h-3" />
                  Message
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
