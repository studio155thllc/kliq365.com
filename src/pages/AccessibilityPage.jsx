/**
 * Accessibility statement - compliance page (from zip policy pack).
 * Renders only after mount so Link/PolicyPageLayout (and any window-dependent code) run only on the client.
 */
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { PolicyPageLayout } from '@/components/PolicyPageLayout';

export default function AccessibilityPage() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ background: '#0a0a0f', color: 'white' }}
      >
        <div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <PolicyPageLayout title="Accessibility">
      <section>
        <h2 className="text-white">Our Commitment</h2>
        <p className="mb-4">
          KLIQ365 is committed to ensuring digital accessibility for people of all abilities. We are continually
          working to improve the accessibility and usability of our platform and ensure that it meets or exceeds
          applicable standards.
        </p>
        <p className="mb-4">
          We strive to adhere to the Web Content Accessibility Guidelines (WCAG) 2.1 Level AA standards and
          comply with applicable accessibility laws and regulations, including the Americans with Disabilities
          Act (ADA) and Section 508 of the Rehabilitation Act.
        </p>
      </section>
      <section>
        <h2 className="text-white">Accessibility Features</h2>
        <p className="mb-3">KLIQ365 includes the following accessibility features:</p>
        <div className="space-y-4">
          <div className="bg-white/5 p-4 rounded-lg">
            <h3 className="text-white font-semibold mb-2">Screen Reader Support</h3>
            <ul className="list-disc pl-6 space-y-1">
              <li>Compatible with popular screen readers (JAWS, NVDA, VoiceOver, TalkBack)</li>
              <li>Semantic HTML and ARIA labels for better navigation</li>
              <li>Alternative text for images and visual content</li>
              <li>Descriptive link text and button labels</li>
            </ul>
          </div>
          <div className="bg-white/5 p-4 rounded-lg">
            <h3 className="text-white font-semibold mb-2">Keyboard Navigation</h3>
            <ul className="list-disc pl-6 space-y-1">
              <li>Full keyboard accessibility without requiring a mouse</li>
              <li>Visible focus indicators on interactive elements</li>
              <li>Logical tab order throughout the interface</li>
              <li>Keyboard shortcuts for common actions</li>
            </ul>
          </div>
          <div className="bg-white/5 p-4 rounded-lg">
            <h3 className="text-white font-semibold mb-2">Visual Accessibility</h3>
            <ul className="list-disc pl-6 space-y-1">
              <li>Adjustable text size and zoom support (up to 200%)</li>
              <li>High contrast mode for improved readability</li>
              <li>Color contrast ratios meeting WCAG AA standards</li>
              <li>Reduced motion option for animations and transitions</li>
              <li>Dark mode and light mode options</li>
            </ul>
          </div>
          <div className="bg-white/5 p-4 rounded-lg">
            <h3 className="text-white font-semibold mb-2">Captions and Transcripts</h3>
            <ul className="list-disc pl-6 space-y-1">
              <li>Support for user-added captions and subtitles</li>
              <li>Audio descriptions for video content where provided</li>
            </ul>
          </div>
          <div className="bg-white/5 p-4 rounded-lg">
            <h3 className="text-white font-semibold mb-2">Mobile Accessibility</h3>
            <ul className="list-disc pl-6 space-y-1">
              <li>Support for iOS VoiceOver and Android TalkBack</li>
              <li>Large touch targets for easier interaction</li>
              <li>Dynamic type support for system font size preferences</li>
            </ul>
          </div>
        </div>
      </section>
      <section>
        <h2 className="text-white">Adjusting Accessibility Settings</h2>
        <p className="mb-3">You can customize your accessibility preferences in the app:</p>
        <ol className="list-decimal pl-6 space-y-2 mb-4">
          <li>Go to <strong>Settings</strong></li>
          <li>Select <strong>Display & Accessibility</strong></li>
          <li>Choose from options including text size, high contrast, reduced motion, dark/light mode, and captions preferences</li>
        </ol>
      </section>
      <section>
        <h2 className="text-white">Third-Party Content</h2>
        <p className="mb-3">
          KLIQ365 hosts content created by users and third parties. While we encourage all users to create
          accessible content, we cannot guarantee the accessibility of user-generated content. We provide
          tools and guidance to help content creators make their posts more accessible, including alt text
          fields for images and caption tools for videos.
        </p>
      </section>
      <section>
        <h2 className="text-white">Feedback and Assistance</h2>
        <p className="mb-3">
          We welcome feedback on the accessibility of KLIQ365. If you encounter accessibility barriers or have
          suggestions for improvement, please contact us:
        </p>
        <div className="bg-blue-500/10 p-4 rounded-lg mb-4">
          <p className="font-medium mb-2">Accessibility Team</p>
          <p>Email: <a href="mailto:accessibility@kliq365.com">accessibility@kliq365.com</a></p>
          <p className="mt-2 text-sm">
            Please include a description of the issue, the page or feature affected, and any assistive
            technology you are using.
          </p>
        </div>
        <p className="mb-3">We aim to respond to all accessibility inquiries within 5 business days.</p>
      </section>
      <section>
        <h2 className="text-white">Resources</h2>
        <ul className="space-y-2">
          <li>
            <a href="https://www.w3.org/WAI/" target="_blank" rel="noopener noreferrer">Web Accessibility Initiative (WAI)</a>
          </li>
          <li>
            <a href="https://www.ada.gov/" target="_blank" rel="noopener noreferrer">Americans with Disabilities Act (ADA)</a>
          </li>
          <li><Link to="/help">KLIQ365 Help Center – Accessibility Guide</Link></li>
        </ul>
      </section>
      <section className="pt-4 border-t border-white/10">
        <p className="text-sm text-gray-500">For accessibility assistance: <a href="mailto:accessibility@kliq365.com">accessibility@kliq365.com</a></p>
      </section>
    </PolicyPageLayout>
  );
}
