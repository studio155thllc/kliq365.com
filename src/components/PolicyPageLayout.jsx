/**
 * Shared layout for standalone policy pages (Appeals, Accessibility, etc.)
 * Matches LegalPage chrome: dark bg, back link, KLIQ365 branding.
 */
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

const KLIQ_STYLES = {
  accent: '#4f7cff',
  accentAlt: '#67e8f9',
  muted: '#9ca3af',
  bg: '#0a0a0f',
};

export function PolicyPageLayout({ title, children }) {
  return (
    <div
      className="min-h-screen px-4 py-8"
      style={{
        background: KLIQ_STYLES.bg,
        color: 'white',
        fontFamily: 'Outfit, system-ui, sans-serif',
      }}
    >
      <link
        href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700&display=swap"
        rel="stylesheet"
      />
      <div className="max-w-2xl mx-auto">
        <Link to="/more">
          <Button
            variant="ghost"
            className="mb-6 -ml-2 text-gray-400 hover:text-white hover:bg-white/5"
            style={{ color: KLIQ_STYLES.muted }}
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Legal
          </Button>
        </Link>
        <div className="flex items-center gap-3 mb-6">
          <img src="/kliq365_logo.png" alt="KLIQ365" className="w-10 h-10 rounded-full object-cover" />
          <div className="text-lg font-bold">
            <span style={{ color: '#4f7cff' }}>KL</span>
            <span style={{ color: '#8b5cf6' }}>IQ</span>
            <span style={{ background: 'linear-gradient(135deg, #67e8f9, #6ee7b7)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>365</span>
          </div>
        </div>
        <h1 className="text-2xl font-bold mb-6 text-white">{title}</h1>
        <div className="policy-content text-gray-300 leading-relaxed space-y-6 [&_.bg-gray-50]:bg-white/5 [&_.bg-blue-50]:bg-blue-500/10 [&_.bg-yellow-50]:bg-amber-500/10 [&_a]:text-[#67e8f9] [&_a:hover]:underline [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:mt-6 [&_h2]:mb-3 [&_h2]:text-white [&_h3]:font-semibold [&_h3]:mb-2 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-2 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:space-y-2">
          {children}
        </div>
        <p className="mt-8 text-sm text-gray-500">Last updated: March 2026</p>
        <p className="mt-2 text-sm text-gray-500">© 2026 KLIQ365. All rights reserved.</p>
      </div>
    </div>
  );
}
