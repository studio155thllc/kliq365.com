/**
 * Migrate seed users and profile data to KLIQ365 IndexedDB.
 * Run once on app init - skips if data already migrated.
 */
import { openDb, putUsers, userCount } from './kliq365Db.js';
import { seedUsers } from './seedUsers.js';

const MIGRATION_KEY = 'kliq365_migration_v1_done';

export async function migrateDataToDb() {
  if (typeof window === 'undefined') return false;
  if (localStorage.getItem(MIGRATION_KEY) === 'true') {
    const count = await userCount();
    if (count > 0) return false; // Already migrated
  }

  try {
    await openDb();
    const usersToStore = seedUsers.map((u) => ({
      ...u,
      migratedAt: new Date().toISOString(),
    }));
    await putUsers(usersToStore);
    localStorage.setItem(MIGRATION_KEY, 'true');
    return true;
  } catch (err) {
    console.warn('KLIQ365 migration failed:', err);
    return false;
  }
}
