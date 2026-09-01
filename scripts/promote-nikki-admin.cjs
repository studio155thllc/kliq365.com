/**
 * One-shot: grant Nikki B admin role on linked Railway Mongo.
 * Run: Get-Content -Raw scripts/promote-nikki-admin.cjs | npx @railway/cli ssh -s kliq365.com -- node
 */
const { MongoClient } = require('mongodb');

(async () => {
  const uri = process.env.MONGODB_URI;
  const dbName = process.env.MONGODB_DB_NAME || 'kliq365';
  if (!uri) {
    console.error('MONGODB_URI missing');
    process.exit(1);
  }

  const client = new MongoClient(uri);
  await client.connect();
  const col = client.db(dbName).collection('users');

  const user = await col.findOne({
    $or: [
      { username: /^itjustnikkibaby$/i },
      { email: /^niccole1031@yahoo\.com$/i },
      { name: /^Nikki B$/i },
    ],
  });

  if (!user) {
    console.error('Nikki B not found');
    process.exit(2);
  }

  const result = await col.updateOne({ _id: user._id }, { $set: { role: 'admin' } });
  console.log(
    JSON.stringify({
      ok: true,
      username: user.username,
      email: user.email,
      name: user.name,
      matched: result.matchedCount,
      modified: result.modifiedCount,
      role: 'admin',
    })
  );
  await client.close();
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
