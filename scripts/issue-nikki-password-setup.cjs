/**
 * Issue self-service admin password setup for Nikki B.
 * - Ensures role: admin
 * - Creates password reset token in Mongo
 * - Emails Nikki + founder copy (amiarr@gmail.com via KLIQ_FOUNDER_EMAIL)
 *
 * Run on Railway:
 *   Get-Content -Raw scripts/issue-nikki-password-setup.cjs | npx @railway/cli ssh -s kliq365.com -- node
 */
const crypto = require('crypto');
const { MongoClient } = require('mongodb');

const NIKKI_EMAIL = 'niccole1031@yahoo.com';
const FOUNDER_EMAIL = (process.env.KLIQ_FOUNDER_EMAIL || 'amiarr@gmail.com').trim().toLowerCase();
const FRONTEND_URL = (process.env.FRONTEND_URL || process.env.APP_URL || 'https://kliq365.com').replace(/\/$/, '');

function hashResetToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}

async function sendResend(to, subject, html, text) {
  const key = process.env.RESEND_API_KEY && String(process.env.RESEND_API_KEY).trim();
  if (!key) return { ok: false, skipped: true, reason: 'no RESEND_API_KEY' };
  const from = process.env.EMAIL_FROM || process.env.RESEND_FROM || 'KLIQ365 <noreply@kliq365.com>';
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to: [to], subject, html, text }),
  });
  const body = await res.text().catch(() => '');
  return { ok: res.ok, status: res.status, body: body.slice(0, 200) };
}

(async () => {
  const uri = process.env.MONGODB_URI;
  const dbName = process.env.MONGODB_DB_NAME || 'kliq365';
  if (!uri) {
    console.error('MONGODB_URI missing');
    process.exit(1);
  }

  const client = new MongoClient(uri);
  await client.connect();
  const db = client.db(dbName);
  const users = db.collection('users');
  const resets = db.collection('password_resets');

  const user = await users.findOne({
    $or: [
      { email: /^niccole1031@yahoo\.com$/i },
      { username: /^itjustnikkibaby$/i },
      { name: /^Nikki B$/i },
    ],
  });

  if (!user) {
    console.error('Nikki B not found');
    process.exit(2);
  }

  await users.updateOne({ _id: user._id }, { $set: { role: 'admin' } });

  const emailNorm = String(user.email || NIKKI_EMAIL).trim().toLowerCase();
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashResetToken(rawToken);
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

  await resets.deleteMany({ email: emailNorm, usedAt: null });
  await resets.insertOne({
    email: emailNorm,
    tokenHash,
    expiresAt,
    usedAt: null,
    createdAt: new Date(),
  });

  const resetUrl = `${FRONTEND_URL}/reset-password?token=${encodeURIComponent(rawToken)}`;
  const displayName = user.name || user.username || 'Nikki B';

  const nikkiMail = await sendResend(
    emailNorm,
    'Set your KLIQ365 admin password',
    `<p>Hi ${displayName},</p><p>Set your <strong>admin</strong> password here (expires in 1 hour):</p><p><a href="${resetUrl}">${resetUrl}</a></p>`,
    `Set your KLIQ365 admin password (expires in 1 hour):\n\n${resetUrl}`
  );

  const founderMail = await sendResend(
    FOUNDER_EMAIL,
    `[KLIQ365 dev copy] ${displayName} — admin password setup link`,
    `<p>Developer copy for Amir — ${displayName} chooses her own password:</p><p><a href="${resetUrl}">${resetUrl}</a></p><p>After she completes reset, enable <code>KLIQ_PASSWORD_COPY_TO_FOUNDER=true</code> on Railway to receive her chosen password by email.</p>`,
    `Developer copy — ${displayName} setup link:\n\n${resetUrl}\n\nSet KLIQ_PASSWORD_COPY_TO_FOUNDER=true to receive her password after she saves it.`
  );

  console.log(
    JSON.stringify(
      {
        ok: true,
        user: {
          email: emailNorm,
          username: user.username,
          name: user.name,
          role: 'admin',
        },
        resetUrl,
        nikkiEmail: nikkiMail,
        founderEmail: founderMail,
        founderInbox: FOUNDER_EMAIL,
      },
      null,
      2
    )
  );

  await client.close();
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
