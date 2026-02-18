/**
 * KLIQ365 IndexedDB - persistent client-side storage for users, profiles, posts.
 * Migrate seed data here for offline-first access.
 */
const DB_NAME = 'kliq365-db';
const DB_VERSION = 1;

let db = null;

export function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      db = req.result;
      resolve(db);
    };
    req.onupgradeneeded = (e) => {
      const database = e.target.result;
      if (!database.objectStoreNames.contains('users')) {
        const usersStore = database.createObjectStore('users', { keyPath: 'id' });
        usersStore.createIndex('username', 'username', { unique: true });
        usersStore.createIndex('email', 'email', { unique: false });
        usersStore.createIndex('role', 'role', { unique: false });
      }
      if (!database.objectStoreNames.contains('posts')) {
        const postsStore = database.createObjectStore('posts', { keyPath: 'id', autoIncrement: true });
        postsStore.createIndex('author_email', 'author_email', { unique: false });
        postsStore.createIndex('created_at', 'created_at', { unique: false });
      }
    };
  });
}

async function ensureDb() {
  if (!db) await openDb();
  return db;
}

export async function getAllUsers() {
  const database = await ensureDb();
  return new Promise((resolve, reject) => {
    const tx = database.transaction('users', 'readonly');
    const req = tx.objectStore('users').getAll();
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function getUserById(id) {
  const database = await ensureDb();
  return new Promise((resolve, reject) => {
    const tx = database.transaction('users', 'readonly');
    const req = tx.objectStore('users').get(id);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function putUser(user) {
  const database = await ensureDb();
  return new Promise((resolve, reject) => {
    const tx = database.transaction('users', 'readwrite');
    const req = tx.objectStore('users').put(user);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function putUsers(users) {
  const database = await ensureDb();
  return new Promise((resolve, reject) => {
    const tx = database.transaction('users', 'readwrite');
    const store = tx.objectStore('users');
    users.forEach((u) => store.put(u));
    tx.oncomplete = () => resolve(users.length);
    tx.onerror = () => reject(tx.error);
  });
}

export async function userCount() {
  const users = await getAllUsers();
  return users.length;
}
