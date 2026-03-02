/**
 * Appeals & Account Decisions - compliance page (from zip policy pack).
 */
import { Link } from 'react-router-dom';
import { PolicyPageLayout } from '@/components/PolicyPageLayout';

export default function AppealsPage() {
  return (
    <PolicyPageLayout title="Appeals & Account Decisions">
      <section>
        <p className="mb-4">
          At KLIQ365, we strive to enforce our <Link to="/community">Community Standards</Link> and <Link to="/terms">Terms of Service</Link> fairly
          and consistently. If you believe we made a mistake in removing your content or taking action on your
          account, you have the right to appeal our decision.
        </p>
      </section>
      <section>
        <h2 className="text-white">What You Can Appeal</h2>
        <p className="mb-3">You can appeal the following decisions:</p>
        <ul className="list-disc pl-6 space-y-2 mb-4">
          <li>Content removal (posts, comments, stories, or live streams)</li>
          <li>Account warnings or restrictions</li>
          <li>Temporary account suspension</li>
          <li>Permanent account suspension or termination</li>
          <li>Profile or page restrictions</li>
          <li>Feature restrictions (e.g., inability to comment, post, or go live)</li>
        </ul>
      </section>
      <section>
        <h2 className="text-white">How to Submit an Appeal</h2>
        <div className="bg-blue-500/10 p-4 rounded-lg mb-4">
          <h3 className="text-white font-semibold mb-2">In-App Appeals</h3>
          <ol className="list-decimal pl-6 space-y-2">
            <li>Go to your notifications or the affected content</li>
            <li>Find the notification about the action we took</li>
            <li>Tap &quot;Request Review&quot; or &quot;Appeal Decision&quot;</li>
            <li>Provide additional context or information</li>
            <li>Submit your appeal</li>
          </ol>
        </div>
        <div className="bg-white/5 p-4 rounded-lg mb-4">
          <h3 className="text-white font-semibold mb-2">Email Appeals</h3>
          <p className="mb-2">If you cannot access the in-app appeal option, email us at:</p>
          <p className="font-medium">appeals@kliq365.com</p>
          <p className="mt-2 text-sm">Include in your email:</p>
          <ul className="list-disc pl-6 space-y-1 text-sm mt-1">
            <li>Your username or account ID</li>
            <li>The content or decision you&apos;re appealing</li>
            <li>Why you believe the decision was incorrect</li>
            <li>Any additional context or evidence</li>
          </ul>
        </div>
      </section>
      <section>
        <h2 className="text-white">Review Timeline</h2>
        <p className="mb-3">
          We aim to review all appeals within <strong>7-10 business days</strong>. Complex cases may take longer.
          You will receive a notification when we&apos;ve made a decision on your appeal.
        </p>
      </section>
      <section>
        <h2 className="text-white">Appeal Outcomes</h2>
        <p className="mb-3">After reviewing your appeal, we will:</p>
        <ul className="list-disc pl-6 space-y-2 mb-4">
          <li><strong>Restore your content or account</strong> if we determine our original decision was incorrect</li>
          <li><strong>Uphold the original decision</strong> if we find it was correct based on our policies</li>
          <li><strong>Provide additional context</strong> about why the decision was made</li>
        </ul>
      </section>
      <section>
        <h2 className="text-white">Final Decisions</h2>
        <p className="mb-3">
          Our appeal decision is final. However, if you believe there are exceptional circumstances or new
          information that was not previously considered, you may contact us at{' '}
          <a href="mailto:legal@kliq365.com">legal@kliq365.com</a>.
        </p>
        <p className="mb-3">
          For residents of the European Union, you have the right to lodge a complaint with your local
          supervisory authority if you believe we have not properly addressed your appeal.
        </p>
      </section>
      <section>
        <h2 className="text-white">Preventing Future Violations</h2>
        <p className="mb-3">To avoid future enforcement actions, please review our policies:</p>
        <ul className="space-y-2">
          <li><Link to="/community">Community Standards</Link> – Learn what content is and isn&apos;t allowed</li>
          <li><Link to="/terms">Terms of Service</Link> – Understand your rights and responsibilities</li>
          <li><Link to="/help">Help Center</Link> – Get answers to common questions</li>
        </ul>
      </section>
      <section className="pt-4 border-t border-white/10">
        <p className="text-sm text-gray-500">Questions? Contact <a href="mailto:appeals@kliq365.com">appeals@kliq365.com</a></p>
      </section>
    </PolicyPageLayout>
  );
}
