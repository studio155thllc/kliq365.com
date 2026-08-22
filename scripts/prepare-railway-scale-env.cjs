const fs = require('fs');

const text = fs.readFileSync('.tmp/vercel-prod.env', 'utf8');
function get(key) {
  const re = new RegExp(`^${key}=(.*)$`, 'm');
  const m = text.match(re);
  if (!m) return null;
  let v = m[1].trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
    v = v.slice(1, -1);
  }
  return v;
}

const blob = get('BLOB_READ_WRITE_TOKEN');
const rollbar =
  get('ROLLBAR_KLIQ365INC_SERVER_TOKEN_1771310962') || get('ROLLBAR_KLIQ_SERVER_TOKEN_1771311046');

if (!blob) {
  console.error('BLOB_READ_WRITE_TOKEN missing from pulled env');
  process.exit(1);
}

const lines = [
  `BLOB_READ_WRITE_TOKEN=${blob}`,
  'EMAIL_FROM=KLIQ365 <noreply@kliq365.com>',
];
if (rollbar) lines.push(`ROLLBAR_ACCESS_TOKEN=${rollbar}`);

fs.writeFileSync('.tmp/railway-set.env', `${lines.join('\n')}\n`);
console.log('prepared keys:', lines.map((l) => l.split('=')[0]).join(', '));
console.log('blob_ok', blob.startsWith('vercel_blob_'));
