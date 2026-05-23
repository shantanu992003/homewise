const { PrismaClient } = require('@prisma/client');

/**
 * Prisma client instance configured for the application
 * @type {PrismaClient}
 */
const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'info', 'warn', 'error'] : ['error'],
});

/**
 * Establishes connection to the database
 * @async
 * @function connectDB
 * @returns {Promise<boolean>} True if connection successful
 * @throws {Error} Exits process if connection fails
 */
async function connectDB() {
  try {
    await prisma.$connect();
    return true;
  } catch (error) {
    console.error('Database connection failed:', error);
    process.exit(1);
  }
}

process.on('beforeExit', async () => {
  await prisma.$disconnect();
});

module.exports = { prisma, connectDB };
