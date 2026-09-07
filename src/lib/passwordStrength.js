/**
 * Shared password strength helpers for registration (browser).
 * Keep rules aligned with backend/server.js validatePasswordStrength.
 */

export const PASSWORD_MIN_LENGTH = 8;

/**
 * @param {string} password
 * @returns {{
 *   ok: boolean,
 *   score: number,
 *   label: 'weak'|'fair'|'good'|'strong',
 *   checks: { id: string, label: string, pass: boolean }[],
 *   message: string | null
 * }}
 */
export function evaluatePasswordStrength(password) {
  const p = String(password || '');
  const checks = [
    { id: 'length', label: `At least ${PASSWORD_MIN_LENGTH} characters`, pass: p.length >= PASSWORD_MIN_LENGTH },
    { id: 'lower', label: 'One lowercase letter', pass: /[a-z]/.test(p) },
    { id: 'upper', label: 'One uppercase letter', pass: /[A-Z]/.test(p) },
    { id: 'number', label: 'One number', pass: /\d/.test(p) },
    { id: 'special', label: 'One symbol (!@#$%…)', pass: /[^A-Za-z0-9]/.test(p) },
  ];
  const passed = checks.filter((c) => c.pass).length;
  const ok = checks.every((c) => c.pass);
  let label = 'weak';
  if (passed >= 5) label = 'strong';
  else if (passed >= 4) label = 'good';
  else if (passed >= 3) label = 'fair';

  const firstFail = checks.find((c) => !c.pass);
  return {
    ok,
    score: passed,
    label,
    checks,
    message: ok ? null : firstFail ? `Use a stronger password: ${firstFail.label.toLowerCase()}.` : 'Password is too weak.',
  };
}
