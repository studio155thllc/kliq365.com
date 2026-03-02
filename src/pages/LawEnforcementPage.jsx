/**
 * Law Enforcement Guidelines - compliance page (from zip policy pack).
 */
import { Link } from 'react-router-dom';
import { PolicyPageLayout } from '@/components/PolicyPageLayout';

export default function LawEnforcementPage() {
  return (
    <PolicyPageLayout title="Law Enforcement Guidelines">
      <section>
        <p className="mb-4">
          KLIQ365 is committed to protecting user privacy while complying with valid legal requests from
          law enforcement and government authorities. This page outlines our policies and procedures for
          handling such requests.
        </p>
      </section>
      <section>
        <h2 className="text-white">Our Principles</h2>
        <ul className="list-disc pl-6 space-y-2 mb-4">
          <li>We respect user privacy and handle all data with care</li>
          <li>We require valid legal process for disclosure of user information</li>
          <li>We notify users of requests when legally permitted</li>
          <li>We challenge overly broad or legally deficient requests</li>
          <li>We advocate for transparency in government data requests</li>
        </ul>
      </section>
      <section>
        <h2 className="text-white">Types of Legal Requests</h2>
        <div className="space-y-4">
          <div className="bg-white/5 p-4 rounded-lg">
            <h3 className="text-white font-semibold mb-2">Subpoenas</h3>
            <p className="text-sm">We may disclose basic subscriber information (name, email, signup date, last login) in response to a valid subpoena.</p>
          </div>
          <div className="bg-white/5 p-4 rounded-lg">
            <h3 className="text-white font-semibold mb-2">Court Orders & Search Warrants</h3>
            <p className="text-sm">A court order or search warrant may compel disclosure of additional account information, activity logs, or content. Content of communications (messages, posts, photos) requires a valid search warrant issued by a court with jurisdiction.</p>
          </div>
          <div className="bg-white/5 p-4 rounded-lg">
            <h3 className="text-white font-semibold mb-2">Emergency Requests</h3>
            <p className="text-sm">In emergencies involving imminent danger of death or serious physical injury, we may disclose information without legal process. We carefully review all emergency requests.</p>
          </div>
        </div>
      </section>
      <section>
        <h2 className="text-white">Requirements for Valid Requests</h2>
        <p className="mb-3">All legal requests must be submitted on official letterhead, include the specific legal authority, identify the user account(s) and information sought with specificity, and be properly served on KLIQ365&apos;s designated agent.</p>
      </section>
      <section>
        <h2 className="text-white">User Notification</h2>
        <p className="mb-3">We notify users before disclosing their information unless prohibited by law (e.g., valid non-disclosure order, emergency, or risk of harm). When permitted, we provide notice so users can seek to quash or limit the request.</p>
      </section>
      <section>
        <h2 className="text-white">Data Preservation</h2>
        <p className="mb-3">We may preserve account data for up to 90 days when requested by law enforcement while they seek legal process. Preservation does not mean disclosure; separate legal process is still required.</p>
      </section>
      <section>
        <h2 className="text-white">International Requests</h2>
        <p className="mb-3">Requests from non-U.S. law enforcement must be made through Mutual Legal Assistance Treaty (MLAT), letters rogatory, or other applicable international agreements.</p>
      </section>
      <section>
        <h2 className="text-white">Contact for Law Enforcement</h2>
        <div className="bg-blue-500/10 p-4 rounded-lg mb-4">
          <p className="font-medium mb-2">For Law Enforcement Requests:</p>
          <p><strong>Email:</strong> legal@kliq365.com</p>
          <p className="mt-2 text-sm">
            <strong>Emergency Requests:</strong> For urgent matters involving imminent danger, email emergency@kliq365.com with &quot;EMERGENCY&quot; in the subject line and include callback information.
          </p>
        </div>
        <p className="text-sm text-gray-500">This contact is for law enforcement only. Users should visit our <Link to="/help">Help Center</Link> for account support.</p>
      </section>
      <section>
        <h2 className="text-white">For Users</h2>
        <p className="mb-3">
          If you have questions about law enforcement access to your data, please review our{' '}
          <Link to="/privacy">Privacy Policy</Link>. For concerns about a specific request, contact{' '}
          <a href="mailto:privacy@kliq365.com">privacy@kliq365.com</a>.
        </p>
      </section>
      <section className="pt-4 border-t border-white/10">
        <p className="text-sm text-gray-500">Last updated: March 2026</p>
      </section>
    </PolicyPageLayout>
  );
}
