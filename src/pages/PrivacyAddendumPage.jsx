/**
 * Privacy Addendum: GDPR & CCPA - compliance page (from zip policy pack).
 */
import { Link } from 'react-router-dom';
import { PolicyPageLayout } from '@/components/PolicyPageLayout';

export default function PrivacyAddendumPage() {
  return (
    <PolicyPageLayout title="Your Privacy Rights (GDPR & CCPA)">
      <section>
        <p className="mb-4">
          This addendum supplements our <Link to="/privacy">Privacy Policy</Link> and
          provides additional information for users in the European Union/EEA (GDPR) and
          California (CCPA/CPRA).
        </p>
      </section>
      <section className="border-t border-white/10 pt-6">
        <h2 className="text-white">For EU/EEA Users (GDPR)</h2>
        <h3 className="text-white font-semibold mb-2 mt-4">Your GDPR Rights</h3>
        <p className="mb-3">Under GDPR, you have the right to:</p>
        <ul className="list-disc pl-6 space-y-2">
          <li><strong>Access</strong> – Request a copy of your personal data</li>
          <li><strong>Rectification</strong> – Correct inaccurate or incomplete data</li>
          <li><strong>Erasure</strong> – Request deletion in certain circumstances</li>
          <li><strong>Restriction</strong> – Limit how we use your data</li>
          <li><strong>Data portability</strong> – Receive your data in a machine-readable format</li>
          <li><strong>Object</strong> – Object to processing based on legitimate interests or direct marketing</li>
          <li><strong>Withdraw consent</strong> – Withdraw consent at any time</li>
          <li><strong>Lodge a complaint</strong> – File a complaint with your supervisory authority</li>
        </ul>
        <h3 className="text-white font-semibold mb-2 mt-4">How to Exercise Your Rights</h3>
        <p className="mb-3">Email <a href="mailto:privacy@kliq365.com">privacy@kliq365.com</a> or use Settings → Privacy → Your Privacy Rights. We respond to verified requests within 45 days.</p>
      </section>
      <section className="border-t border-white/10 pt-6">
        <h2 className="text-white">For California Users (CCPA/CPRA)</h2>
        <h3 className="text-white font-semibold mb-2 mt-4">Your California Privacy Rights</h3>
        <ul className="list-disc pl-6 space-y-2">
          <li><strong>Right to Know</strong> – Request information about the personal information we collect, use, and share</li>
          <li><strong>Right to Delete</strong> – Request deletion (subject to certain exceptions)</li>
          <li><strong>Right to Correct</strong> – Request correction of inaccurate information</li>
          <li><strong>Right to Opt-Out of Sale/Sharing</strong> – Opt out of &quot;sale&quot; or &quot;sharing&quot; for targeted advertising</li>
          <li><strong>Right to Limit Sensitive Personal Information</strong> – Limit use of sensitive personal information</li>
          <li><strong>Right to Non-Discrimination</strong> – Not be discriminated against for exercising your rights</li>
        </ul>
        <h3 className="text-white font-semibold mb-2 mt-4">How to Exercise Your Rights</h3>
        <p className="mb-3">Go to Settings → Privacy → Your Privacy Rights, or email <a href="mailto:privacy@kliq365.com">privacy@kliq365.com</a>. We verify identity before processing and respond within 45 days.</p>
        <p className="text-sm">We do not sell your personal information in the traditional sense. We may share certain data with advertising partners for targeted advertising; you can opt out via Settings → Privacy → Do Not Sell or Share My Personal Information.</p>
      </section>
      <section className="border-t border-white/10 pt-6">
        <h2 className="text-white">Contact</h2>
        <p className="mb-3">For privacy questions or to exercise your rights: <a href="mailto:privacy@kliq365.com">privacy@kliq365.com</a></p>
        <p className="text-sm">We will not discriminate against you for exercising your privacy rights.</p>
      </section>
      <section className="pt-4 border-t border-white/10">
        <p className="text-sm text-gray-500">Last updated: March 2026. For full details see our <Link to="/privacy">Privacy Policy</Link>.</p>
      </section>
    </PolicyPageLayout>
  );
}
