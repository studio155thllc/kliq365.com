/**
 * Cookie consent banner for GDPR/CCPA-style compliance.
 * Shown until user accepts or rejects; choice stored in localStorage.
 */
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

const STORAGE_KEY = 'kliq365_cookie_consent';

export function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const value = localStorage.getItem(STORAGE_KEY);
    if (value === null || value === '') setVisible(true);
  }, []);

  const setConsent = (value) => {
    localStorage.setItem(STORAGE_KEY, value);
    if (typeof document !== 'undefined') {
      document.documentElement.removeAttribute('data-cookie-banner');
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-[9999] px-4 py-3 shadow-lg border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-sm"
      style={{
        background: 'rgba(10, 10, 15, 0.95)',
        color: '#e5e7eb',
      }}
      role="dialog"
      aria-label="Cookie consent"
    >
      <p className="flex-1 min-w-[200px]">
        We use cookies and similar technologies to run the service, improve your experience, and show relevant content. By continuing you agree to our{' '}
        <Link to="/cookies" className="underline" style={{ color: '#67e8f9' }}>Cookie Policy</Link>.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setConsent('rejected')}
          className="px-3 py-1.5 rounded-lg border border-white/20 hover:bg-white/10 transition-colors"
        >
          Reject non-essential
        </button>
        <Link
          to="/cookies"
          className="px-3 py-1.5 rounded-lg border border-white/20 hover:bg-white/10 transition-colors inline-block"
        >
          Manage
        </Link>
        <button
          type="button"
          onClick={() => setConsent('accepted')}
          className="px-4 py-1.5 rounded-lg font-medium transition-colors"
          style={{ background: '#4f7cff', color: '#fff' }}
        >
          Accept all
        </button>
      </div>
    </div>
  );
}
