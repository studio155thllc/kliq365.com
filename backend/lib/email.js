/**
 * Outbound email for password resets and transactional mail.
 * Providers: Resend (preferred) via RESEND_API_KEY.
 * Falls back to console.log when no provider is configured.
 *
 * Resend requires EMAIL_FROM to use a verified domain (https://resend.com/domains).
 * Until kliq365.com is verified, either:
 *   - Verify DNS for kliq365.com and keep EMAIL_FROM=KLIQ365 <noreply@kliq365.com>, or
 *   - For limited testing only: EMAIL_FROM=KLIQ365 <beth.t@example.com>
 *     (Resend onboarding address — can only send to your Resend account email).
 */
async function sendPasswordResetEmail({ to, resetUrl }) {
  const primaryFrom =
    process.env.EMAIL_FROM ||
    process.env.RESEND_FROM ||
    'KLIQ365 <noreply@kliq365.com>';
  const subject = 'Reset your KLIQ365 password';
  const text =
    `Reset your KLIQ365 password using this link (expires in 1 hour):\n\n${resetUrl}\n\n` +
    `If you did not request this, you can ignore this email.`;
  const html =
    `<p>Reset your KLIQ365 password using this link (expires in 1 hour):</p>` +
    `<p><a href="${resetUrl}">${resetUrl}</a></p>` +
    `<p>If you did not request this, you can ignore this email.</p>`;

  const resendKey = process.env.RESEND_API_KEY && String(process.env.RESEND_API_KEY).trim();
  if (resendKey) {
    const trySend = async (from) => {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ from, to: [to], subject, html, text }),
      });
      const body = await res.text().catch(() => '');
      return { ok: res.ok, status: res.status, body, from };
    };

    let result = await trySend(primaryFrom);
    // Unverified custom domain → retry Resend onboarding sender (only delivers to the Resend account email).
    if (!result.ok && /not verified|domain/i.test(result.body) && !/beth\.t@example\.com/i.test(primaryFrom)) {
      console.warn('[email] primary From failed domain check; retrying beth.t@example.com');
      result = await trySend('KLIQ365 <beth.t@example.com>');
    }
    if (!result.ok) {
      const hint =
        /not verified|domain/i.test(result.body)
          ? ' — verify EMAIL_FROM domain at https://resend.com/domains (GoDaddy DNS for kliq365.com)'
          : '';
      throw new Error(`Resend failed (${result.status}): ${result.body.slice(0, 200)}${hint}`);
    }
    return { ok: true, provider: 'resend', from: result.from };
  }

  const smtpUrl = process.env.SMTP_URL && String(process.env.SMTP_URL).trim();
  if (smtpUrl) {
    console.warn('[email] SMTP_URL set but no SMTP client bundled — use RESEND_API_KEY instead.');
  }

  console.log(`[email:fallback] password-reset to=${to} url=${resetUrl}`);
  return { ok: true, provider: 'log', resetUrl };
}

function emailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && String(process.env.RESEND_API_KEY).trim());
}

module.exports = { sendPasswordResetEmail, emailConfigured };
