import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, Lock, Eye, Database, Users, Globe } from 'lucide-react';
import SEOEnhanced from '../components/SEOEnhanced';

export default function Privacy() {
  return (
    <div style={{ 
      minHeight: '100vh', 
      background: '#0a0a0f', 
      color: '#ffffff',
      padding: '2rem 1rem',
      fontFamily: 'system-ui, -apple-system, sans-serif'
    }}>
      <SEOEnhanced
        title="Privacy Policy"
        description="Read the KLIQ365 Privacy Policy to understand what data we collect, how it is used, how it is shared, and which rights you can exercise."
      />
      
      <div style={{ maxWidth: '800px', margin: '0 auto' }}>
        <Link 
          to="/" 
          style={{ 
            display: 'inline-flex', 
            alignItems: 'center', 
            gap: '0.5rem',
            color: '#818cf8',
            textDecoration: 'none',
            marginBottom: '2rem',
            fontSize: '0.9rem'
          }}
        >
          ← Back to Home
        </Link>

        <div style={{ marginBottom: '3rem' }}>
          <h1 style={{ fontSize: '2.5rem', fontWeight: 800, marginBottom: '1rem' }}>
            Privacy Policy
          </h1>
          <p style={{ color: '#9ca3af', fontSize: '1rem' }}>
            Last Updated: February 20, 2026
          </p>
        </div>

        <div style={{ lineHeight: '1.8', fontSize: '1rem', color: '#e5e7eb' }}>
          <section style={{ marginBottom: '3rem' }}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Shield className="w-6 h-6" style={{ color: '#6366f1' }} />
              1. Introduction
            </h2>
            <p style={{ marginBottom: '1rem' }}>
              Welcome to KLIQ365 ("we," "our," or "us"). We are committed to protecting your privacy and ensuring you have a positive experience on our platform. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our mobile application and website.
            </p>
            <p>
              By using KLIQ365, you agree to the collection and use of information in accordance with this policy. If you do not agree with our policies and practices, do not use our services.
            </p>
          </section>

          <section style={{ marginBottom: '3rem' }}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Database className="w-6 h-6" style={{ color: '#6366f1' }} />
              2. Information We Collect
            </h2>
            
            <h3 style={{ fontSize: '1.2rem', fontWeight: 600, marginTop: '1.5rem', marginBottom: '0.5rem' }}>
              2.1 Information You Provide
            </h3>
            <ul style={{ listStyle: 'disc', paddingLeft: '2rem', marginBottom: '1rem' }}>
              <li><strong>Account Information:</strong> Username, email address, password, profile photo, bio, location</li>
              <li><strong>Content:</strong> Posts, photos, videos, stories, comments, messages, and other content you create</li>
              <li><strong>Profile Data:</strong> Display name, website, education, work information</li>
              <li><strong>Payment Information:</strong> If you make purchases, payment card information (processed by third-party payment processors)</li>
            </ul>

            <h3 style={{ fontSize: '1.2rem', fontWeight: 600, marginTop: '1.5rem', marginBottom: '0.5rem' }}>
              2.2 Automatically Collected Information
            </h3>
            <ul style={{ listStyle: 'disc', paddingLeft: '2rem', marginBottom: '1rem' }}>
              <li><strong>Device Information:</strong> Device type, operating system, unique device identifiers, mobile network information</li>
              <li><strong>Usage Data:</strong> How you interact with the app, features used, time spent, pages viewed</li>
              <li><strong>Location Data:</strong> If you enable location services, we may collect your approximate location</li>
              <li><strong>Log Data:</strong> IP address, browser type, access times, pages visited, referring URLs</li>
              <li><strong>Cookies and Tracking:</strong> We use cookies and similar technologies to track activity and preferences</li>
            </ul>

            <h3 style={{ fontSize: '1.2rem', fontWeight: 600, marginTop: '1.5rem', marginBottom: '0.5rem' }}>
              2.3 Third-Party Information
            </h3>
            <p>
              We may receive information about you from third-party services you connect to KLIQ365, such as social media platforms or payment processors.
            </p>
          </section>

          <section style={{ marginBottom: '3rem' }}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Eye className="w-6 h-6" style={{ color: '#6366f1' }} />
              3. How We Use Your Information
            </h2>
            <ul style={{ listStyle: 'disc', paddingLeft: '2rem' }}>
              <li>Provide, maintain, and improve our services</li>
              <li>Process transactions and send related information</li>
              <li>Send you technical notices, updates, and support messages</li>
              <li>Respond to your comments, questions, and requests</li>
              <li>Personalize your experience and show relevant content</li>
              <li>Monitor and analyze trends, usage, and activities</li>
              <li>Detect, prevent, and address technical issues and fraud</li>
              <li>Comply with legal obligations and enforce our terms</li>
            </ul>
          </section>

          <section style={{ marginBottom: '3rem' }}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Users className="w-6 h-6" style={{ color: '#6366f1' }} />
              4. How We Share Your Information
            </h2>
            <p style={{ marginBottom: '1rem' }}>
              We do not sell your personal information. We may share your information in the following circumstances:
            </p>
            <ul style={{ listStyle: 'disc', paddingLeft: '2rem' }}>
              <li><strong>Public Content:</strong> Posts, comments, and profile information you make public are visible to all users</li>
              <li><strong>Service Providers:</strong> Third-party vendors who perform services on our behalf (hosting, analytics, payment processing)</li>
              <li><strong>Legal Requirements:</strong> When required by law or to protect our rights and safety</li>
              <li><strong>Business Transfers:</strong> In connection with a merger, acquisition, or sale of assets</li>
              <li><strong>With Your Consent:</strong> When you explicitly authorize us to share your information</li>
            </ul>
          </section>

          <section style={{ marginBottom: '3rem' }}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Lock className="w-6 h-6" style={{ color: '#6366f1' }} />
              5. Data Security
            </h2>
            <p style={{ marginBottom: '1rem' }}>
              We implement appropriate technical and organizational measures to protect your personal information:
            </p>
            <ul style={{ listStyle: 'disc', paddingLeft: '2rem' }}>
              <li>Encryption of data in transit (HTTPS/TLS)</li>
              <li>Secure storage of passwords using industry-standard hashing</li>
              <li>Regular security assessments and updates</li>
              <li>Access controls and authentication</li>
              <li>Monitoring for unauthorized access</li>
            </ul>
            <p style={{ marginTop: '1rem' }}>
              However, no method of transmission over the Internet or electronic storage is 100% secure. While we strive to protect your data, we cannot guarantee absolute security.
            </p>
          </section>

          <section style={{ marginBottom: '3rem' }}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '1rem' }}>
              6. Your Rights and Choices
            </h2>
            <p style={{ marginBottom: '1rem' }}>You have the following rights regarding your personal information:</p>
            <ul style={{ listStyle: 'disc', paddingLeft: '2rem' }}>
              <li><strong>Access:</strong> Request a copy of your personal data</li>
              <li><strong>Correction:</strong> Update or correct inaccurate information</li>
              <li><strong>Deletion:</strong> Request deletion of your account and data</li>
              <li><strong>Portability:</strong> Export your data in a machine-readable format</li>
              <li><strong>Opt-Out:</strong> Unsubscribe from marketing communications</li>
              <li><strong>Location:</strong> Disable location services in device settings</li>
            </ul>
            <p style={{ marginTop: '1rem' }}>
              To exercise these rights, contact us at <a href="mailto:privacy@kliq365.com" style={{ color: '#818cf8' }}>privacy@kliq365.com</a>
            </p>
          </section>

          <section style={{ marginBottom: '3rem' }}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '1rem' }}>
              7. Children's Privacy
            </h2>
            <p>
              KLIQ365 is not intended for users under the age of 13. We do not knowingly collect personal information from children under 13. If you are a parent or guardian and believe your child has provided us with personal information, please contact us immediately.
            </p>
          </section>

          <section style={{ marginBottom: '3rem' }}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '1rem' }}>
              8. International Data Transfers
            </h2>
            <p>
              Your information may be transferred to and processed in countries other than your country of residence. These countries may have data protection laws that differ from those in your country. By using our services, you consent to the transfer of your information to these countries.
            </p>
          </section>

          <section style={{ marginBottom: '3rem' }}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '1rem' }}>
              9. Changes to This Privacy Policy
            </h2>
            <p>
              We may update this Privacy Policy from time to time. We will notify you of any changes by posting the new Privacy Policy on this page and updating the "Last Updated" date. You are advised to review this Privacy Policy periodically for any changes.
            </p>
          </section>

          <section style={{ marginBottom: '3rem' }}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Globe className="w-6 h-6" style={{ color: '#6366f1' }} />
              10. Contact Us
            </h2>
            <p style={{ marginBottom: '1rem' }}>
              If you have any questions about this Privacy Policy, please contact us:
            </p>
            <div style={{ background: 'rgba(99, 102, 241, 0.1)', padding: '1.5rem', borderRadius: '12px', border: '1px solid rgba(99, 102, 241, 0.2)' }}>
              <p style={{ marginBottom: '0.5rem' }}><strong>Email:</strong> <a href="mailto:privacy@kliq365.com" style={{ color: '#818cf8' }}>privacy@kliq365.com</a></p>
              <p style={{ marginBottom: '0.5rem' }}><strong>Website:</strong> <a href="https://kliq365.com" style={{ color: '#818cf8' }}>https://kliq365.com</a></p>
              <p><strong>Address:</strong> KLIQ365 Inc., [Your Address]</p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
