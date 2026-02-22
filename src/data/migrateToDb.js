/**
 * Migrate users to KLIQ365 IndexedDB.
 * No demo/seed users - real users are added on registration.
 */
import { openDb, userCount } from './kliq365Db.js';

const MIGRATION_KEY = 'kliq365_migration_v2_done';

export async function migrateDataToDb() {
  if (typeof window === 'undefined') return false;
  if (localStorage.getItem(MIGRATION_KEY) === 'true') return false;

  try {
    await openDb();
    localStorage.setItem(MIGRATION_KEY, 'true');
    return false; // Nothing to migrate - no seed users
  } catch (err) {
    console.warn('KLIQ365 migration failed:', err);
    return false;
  }
}
