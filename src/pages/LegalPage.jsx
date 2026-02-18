/**
 * Generic legal/policy page - Privacy, Terms, etc.
 */
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

const PAGES = {
  privacy: { title: 'Privacy Policy', content: 'Your privacy matters. KLIQ365 collects and uses your data to provide the best social experience. We do not sell your personal information.' },
  'consumer-health-privacy': { title: 'Consumer Health Privacy', content: 'Health-related content shared on KLIQ365 is protected. We comply with applicable health privacy regulations.' },
  terms: { title: 'Terms of Service', content: 'By using KLIQ365, you agree to our terms. Use the platform responsibly and respect our community guidelines.' },
  advertising: { title: 'Advertising', content: 'KLIQ365 offers advertising opportunities for brands and creators. Contact us for partnership inquiries.' },
  'ad-choices': { title: 'Ad Choices', content: 'You can control the ads you see. Manage your ad preferences in Settings.' },
  cookies: { title: 'Cookies', content: 'We use cookies to improve your experience, analyze traffic, and personalize content. You can manage cookie preferences.' },
  more: { title: 'More', content: 'Explore additional resources, help center, and platform information.' },
};

export default function LegalPage({ slug }) {
  const page = PAGES[slug] || { title: 'Page', content: 'Content coming soon.' };

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white p-6">
      <div className="max-w-2xl mx-auto">
        <Link to="/">
          <Button variant="ghost" className="mb-6 -ml-2">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </Button>
        </Link>
        <h1 className="text-2xl font-bold mb-4">{page.title}</h1>
        <p className="text-gray-400 leading-relaxed">{page.content}</p>
        <p className="mt-8 text-sm text-gray-500">
          Last updated: {new Date().toLocaleDateString()}
        </p>
      </div>
    </div>
  );
}
