/**
 * Reliable transactional email (Resend).
 * - Retries transient failures with backoff
 * - Falls back to alternate From on domain errors
 * - Durable outbox (Redis when available, else in-memory) until Resend accepts
 * - Background worker drains the outbox so sends keep retrying across requests
 */
const { getRedis } = require('./redis');

const OUTBOX_KEY = 'kliq365:email:outbox';
const MAX_INLINE_ATTEMPTS = Math.max(3, Number(process.env.EMAIL_INLINE_RETRIES) || 6);
const MAX_OUTBOX_ATTEMPTS = Math.max(20, Number(process.env.EMAIL_OUTBOX_RETRIES) || 40);
const OUTBOX_POLL_MS = Math.max(2000, Number(process.env.EMAIL_OUTBOX_POLL_MS) || 5000);

/** @type {Array<object>} */
const memoryOutbox = [];
let workerStarted = false;

function getFromAddress() {
  return (
    process.env.EMAIL_FROM ||
    process.env.RESEND_FROM ||
    'KLIQ365 <noreply@kliq365.com>'
  );
}

function emailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && String(process.env.RESEND_API_KEY).trim());
}

function requireResendKey() {
  const key = process.env.RESEND_API_KEY && String(process.env.RESEND_API_KEY).trim();
  if (!key) {
    throw new Error('RESEND_API_KEY is required for transactional email');
  }
  return key;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTransientStatus(status) {
  return status === 408 || status === 429 || status >= 500;
}

async function resendOnce({ to, subject, html, text, from }) {
  const resendKey = requireResendKey();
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
}

/**
 * Attempt delivery via Resend with From fallbacks (no long retry loop).
 */
async function attemptResendDelivery(payload) {
  const primaryFrom = getFromAddress();
  const fromCandidates = [primaryFrom];
  if (!/beth\.t@example\.com/i.test(primaryFrom)) {
    fromCandidates.push('KLIQ365 <beth.t@example.com>');
  }

  let lastErr = null;
  for (const from of fromCandidates) {
    try {
      const result = await resendOnce({ ...payload, from });
      if (result.ok) {
        return { ok: true, provider: 'resend', from: result.from };
      }
      lastErr = new Error(`Resend failed (${result.status}): ${String(result.body || '').slice(0, 240)}`);
      // Domain not verified → try next From; other 4xx (except 429) may be permanent for this From
      if (result.status === 403 && /not verified|domain/i.test(result.body)) {
        console.warn(`[email] From rejected (${from}); trying next sender if any`);
        continue;
      }
      if (!isTransientStatus(result.status) && result.status !== 403) {
        throw lastErr;
      }
      if (isTransientStatus(result.status)) {
        throw lastErr;
      }
    } catch (err) {
      lastErr = err;
      if (err?.cause || err?.name === 'TypeError' || /fetch|network|ECONN|ETIMEDOUT/i.test(String(err?.message || err))) {
        throw err;
      }
    }
  }
  throw lastErr || new Error('Resend delivery failed');
}

/**
 * Inline retries until Resend accepts, or throws after MAX_INLINE_ATTEMPTS.
 */
async function sendWithInlineRetries(payload) {
  let lastErr = null;
  for (let attempt = 1; attempt <= MAX_INLINE_ATTEMPTS; attempt += 1) {
    try {
      return await attemptResendDelivery(payload);
    } catch (err) {
      lastErr = err;
      const delay = Math.min(8000, 250 * 2 ** (attempt - 1));
      console.warn(
        `[email] attempt ${attempt}/${MAX_INLINE_ATTEMPTS} failed for ${payload.to}: ${err?.message || err} — retry in ${delay}ms`,
      );
      if (attempt < MAX_INLINE_ATTEMPTS) await sleep(delay);
    }
  }
  throw lastErr || new Error('Email send failed after inline retries');
}

async function enqueueOutbox(job) {
  const item = {
    ...job,
    enqueuedAt: Date.now(),
    attempts: Number(job.attempts) || 0,
  };
  const r = getRedis();
  if (r) {
    try {
      await r.rPush(OUTBOX_KEY, JSON.stringify(item));
      console.warn(`[email] queued for retry → ${item.to} (${item.kind || 'mail'})`);
      return { ok: true, provider: 'outbox', queued: true };
    } catch (err) {
      console.warn('[email] Redis outbox push failed, using memory:', err?.message || err);
    }
  }
  memoryOutbox.push(item);
  console.warn(`[email] memory-queued for retry → ${item.to} (${item.kind || 'mail'})`);
  return { ok: true, provider: 'outbox', queued: true };
}

async function popOutboxJob() {
  const r = getRedis();
  if (r) {
    try {
      const raw = await r.lPop(OUTBOX_KEY);
      if (raw) return JSON.parse(raw);
    } catch (err) {
      console.warn('[email] Redis outbox pop failed:', err?.message || err);
    }
  }
  return memoryOutbox.shift() || null;
}

/**
 * Deliver now (with retries). If still failing, enqueue until success.
 * Returns only after Resend accepts OR the job is safely queued for the worker.
 */
async function sendReliable(payload) {
  requireResendKey();
  try {
    return await sendWithInlineRetries(payload);
  } catch (err) {
    console.error(`[email] inline delivery exhausted for ${payload.to}:`, err?.message || err);
    return enqueueOutbox({
      to: payload.to,
      subject: payload.subject,
      html: payload.html,
      text: payload.text,
      kind: payload.kind || 'transactional',
      attempts: 0,
    });
  }
}

async function processOutboxOnce() {
  const job = await popOutboxJob();
  if (!job) return false;
  const attempts = (Number(job.attempts) || 0) + 1;
  try {
    await sendWithInlineRetries({
      to: job.to,
      subject: job.subject,
      html: job.html,
      text: job.text,
    });
    console.log(`[email] outbox delivered → ${job.to} (${job.kind || 'mail'}) after ${attempts} outbox attempt(s)`);
    return true;
  } catch (err) {
    if (attempts >= MAX_OUTBOX_ATTEMPTS) {
      console.error(
        `[email] OUTBOX ABANDONED after ${attempts} attempts → ${job.to}: ${err?.message || err}`,
      );
      // Re-queue with delay metadata so we never silently drop critical mail — keep trying with capped backoff.
      await enqueueOutbox({ ...job, attempts: Math.floor(MAX_OUTBOX_ATTEMPTS / 2) });
      return true;
    }
    await enqueueOutbox({ ...job, attempts });
    console.warn(`[email] outbox re-queued (${attempts}/${MAX_OUTBOX_ATTEMPTS}) → ${job.to}`);
    return true;
  }
}

function startEmailOutboxWorker() {
  if (workerStarted) return;
  workerStarted = true;
  if (!emailConfigured()) {
    console.error('❌ RESEND_API_KEY missing — transactional email cannot send until configured');
    return;
  }
  console.log(`✅ Email outbox worker started (poll ${OUTBOX_POLL_MS}ms)`);
  const tick = async () => {
    try {
      let processed = 0;
      // Drain a few jobs per tick so a backlog clears faster
      while (processed < 5) {
        const did = await processOutboxOnce();
        if (!did) break;
        processed += 1;
      }
    } catch (err) {
      console.warn('[email] outbox worker tick error:', err?.message || err);
    } finally {
      setTimeout(tick, OUTBOX_POLL_MS);
    }
  };
  setTimeout(tick, 1500);
}

async function sendPasswordResetEmail({ to, resetUrl }) {
  const subject = 'Reset your KLIQ365 password';
  const text =
    `Reset your KLIQ365 password using this link (expires in 1 hour):\n\n${resetUrl}\n\n` +
    `If you did not request this, you can ignore this email.`;
  const html =
    `<p>Reset your KLIQ365 password using this link (expires in 1 hour):</p>` +
    `<p><a href="${resetUrl}">${resetUrl}</a></p>` +
    `<p>If you did not request this, you can ignore this email.</p>`;

  return sendReliable({
    to,
    subject,
    html,
    text,
    kind: 'password-reset',
  });
}

/** Notify the account owner that their password was changed successfully. */
async function sendPasswordChangedEmail({ to, loginUrl }) {
  const subject = 'Your KLIQ365 password was changed';
  const signIn =
    loginUrl ||
    process.env.FRONTEND_URL ||
    process.env.APP_URL ||
    'https://kliq365.com/login';
  const text =
    `Your KLIQ365 password was changed successfully.\n\n` +
    `If you made this change, you can sign in here: ${signIn}\n\n` +
    `If you did not change your password, reset it immediately using Forgot password on the login page ` +
    `and contact support if you need help securing your account.`;
  const html =
    `<p>Your KLIQ365 password was changed successfully.</p>` +
    `<p>If you made this change, you can <a href="${signIn}">sign in here</a>.</p>` +
    `<p>If you did <strong>not</strong> change your password, use <strong>Forgot password</strong> on the login page right away ` +
    `and contact support if you need help securing your account.</p>`;

  return sendReliable({
    to,
    subject,
    html,
    text,
    kind: 'password-changed',
  });
}

function getFounderEmail() {
  return String(process.env.KLIQ_FOUNDER_EMAIL || 'amiarr@gmail.com').trim().toLowerCase();
}

function founderPasswordCopyEnabled() {
  return process.env.KLIQ_PASSWORD_COPY_TO_FOUNDER === 'true';
}

/** Founder copy: setup link for an admin who will choose their own password. */
async function sendPasswordSetupLinkToFounder({ founderEmail, targetEmail, targetName, resetUrl }) {
  const founder = String(founderEmail || getFounderEmail()).trim().toLowerCase();
  if (!founder) return { ok: false, skipped: true };
  const who = targetName || targetEmail || 'Admin user';
  const subject = `[KLIQ365 dev copy] ${who} — admin password setup link`;
  const text =
    `Developer copy — ${who} (${targetEmail}) can set their own admin password here (expires in 1 hour):\n\n` +
    `${resetUrl}\n\n` +
    `Forward to them if email delivery failed. When they complete reset, you may receive their chosen password if KLIQ_PASSWORD_COPY_TO_FOUNDER=true.`;
  const html =
    `<p><strong>Developer copy</strong> — ${who} (<code>${targetEmail}</code>) can set their own admin password:</p>` +
    `<p><a href="${resetUrl}">${resetUrl}</a></p>` +
    `<p>Expires in 1 hour. Forward if their inbox did not receive the link.</p>`;

  return sendReliable({
    to: founder,
    subject,
    html,
    text,
    kind: 'founder-setup-copy',
  });
}

/** Founder copy: plaintext password after admin completes self-service reset (opt-in env). */
async function sendAdminPasswordCopyToFounder({ founderEmail, targetEmail, targetName, newPassword, loginUrl }) {
  const founder = String(founderEmail || getFounderEmail()).trim().toLowerCase();
  if (!founder || !founderPasswordCopyEnabled()) return { ok: false, skipped: true };
  const who = targetName || targetEmail || 'Admin user';
  const signIn = loginUrl || process.env.FRONTEND_URL || 'https://kliq365.com/login';
  const subject = `[KLIQ365 dev copy] ${who} set a new admin password`;
  const text =
    `Developer copy — ${who} (${targetEmail}) chose a new admin password:\n\n` +
    `Password: ${newPassword}\n\nSign in: ${signIn}\n\n` +
    `Store this securely. KLIQ365 only keeps a bcrypt hash on the server.`;
  const html =
    `<p><strong>Developer copy</strong> — ${who} (<code>${targetEmail}</code>) set a new admin password.</p>` +
    `<p><strong>Password:</strong> <code>${newPassword}</code></p>` +
    `<p><a href="${signIn}">Sign in</a></p>` +
    `<p>Store securely — the server only stores a bcrypt hash.</p>`;

  return sendReliable({
    to: founder,
    subject,
    html,
    text,
    kind: 'founder-password-copy',
  });
}

module.exports = {
  sendPasswordResetEmail,
  sendPasswordChangedEmail,
  sendPasswordSetupLinkToFounder,
  sendAdminPasswordCopyToFounder,
  getFounderEmail,
  founderPasswordCopyEnabled,
  emailConfigured,
  startEmailOutboxWorker,
  sendReliable,
};
