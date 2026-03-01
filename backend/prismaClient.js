let prisma = null;

try {
  // Only initialize Prisma when a DATABASE_URL is configured
  if (process.env.DATABASE_URL) {
    // eslint-disable-next-line global-require
    const { PrismaClient } = require('@prisma/client');
    prisma = new PrismaClient();
  }
} catch (err) {
  // In environments without @prisma/client generated, fall back to in-memory storage
  // and avoid crashing the backend.
  console.warn('Prisma client not initialized:', err.message);
}

module.exports = prisma;

