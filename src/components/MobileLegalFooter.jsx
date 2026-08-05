import { Fragment } from 'react';
import { Link } from 'react-router-dom';

const MOBILE_LEGAL_LINKS = [
  { to: '/privacy', label: 'Privacy' },
  { to: '/consumer-health-privacy', label: 'Consumer Health Privacy' },
  { to: '/terms', label: 'Terms' },
  { to: '/copyright', label: 'Copyright' },
  { to: '/community', label: 'Community' },
  { to: '/help', label: 'Help' },
  { to: '/careers', label: 'Careers' },
  { to: '/advertising', label: 'Advertising' },
  { to: '/ad-choices', label: 'Ad Choices' },
  { to: '/cookies', label: 'Cookies' },
  { to: '/appeals', label: 'Appeals' },
  { to: '/accessibility', label: 'Accessibility' },
  { to: '/official', label: 'Official' },
  { to: '/more', label: 'More' },
];

/** Space reserved above the screen bottom for the legal link strip (px). */
export const MOBILE_LEGAL_FOOTER_HEIGHT_PX = 52;

export function MobileLegalFooter({ theme, visible = true }) {
  if (!visible) return null;

  return (
    <footer
      className="absolute bottom-0 left-0 right-0 z-20 px-2 pt-1 pb-1"
      style={{
        background: theme.bg,
        borderTop: `1px solid ${theme.border}`,
      }}
      aria-label="Legal and policies"
    >
      <nav
        className="flex flex-wrap justify-center items-center gap-x-1 gap-y-0.5 text-[9px] leading-snug"
        style={{ color: theme.textMuted }}
      >
        {MOBILE_LEGAL_LINKS.map((link, index) => (
          <Fragment key={link.to}>
            {index > 0 && <span aria-hidden>·</span>}
            <Link to={link.to} className="hover:underline" style={{ color: theme.textMuted }}>
              {link.label}
            </Link>
          </Fragment>
        ))}
      </nav>
    </footer>
  );
}
