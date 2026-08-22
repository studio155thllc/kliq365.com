const fs = require('fs');
const { spawnSync } = require('child_process');

const text = fs.readFileSync('.tmp/railway-set.env', 'utf8');
const pairs = text
  .split(/\r?\n/)
  .map((l) => l.trim())
  .filter(Boolean)
  .map((l) => {
    const i = l.indexOf('=');
    return { key: l.slice(0, i), value: l.slice(i + 1) };
  });

for (const { key, value } of pairs) {
  const r = spawnSync(
    'npx',
    ['--yes', '@railway/cli', 'variable', 'set', key, '--stdin', '-s', 'kliq365.com', '--skip-deploys'],
    {
      input: value,
      encoding: 'utf8',
      shell: true,
    }
  );
  if (r.status !== 0) {
    console.error('failed', key, r.stderr || r.stdout);
    process.exit(r.status || 1);
  }
  console.log('set', key);
}
console.log('done');
