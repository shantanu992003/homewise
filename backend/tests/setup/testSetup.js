/**
 * Jest Test Setup Configuration
 * Runs before each test suite to configure the test environment
 */

const { PrismaClient } = require('@prisma/client');
const dotenv = require('dotenv');

// Load test environment variables
dotenv.config({ path: '.env.test' });

// Global test configuration
process.env.NODE_ENV = 'test';

// Extend Jest timeout for integration tests
jest.setTimeout(30000);

// Global test database instance
global.testDb = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL,
    },
  },
  log: [], // Disable Prisma logging in tests
});

// Global test utilities
global.testUtils = {
  // Clean database between tests
  async cleanDatabase() {
    const tablenames = await global.testDb.$queryRaw`
      SELECT tablename FROM pg_tables WHERE schemaname='public'
    `;

    for (const { tablename } of tablenames) {
      if (tablename !== '_prisma_migrations') {
        await global.testDb.$executeRawUnsafe(`TRUNCATE TABLE "public"."${tablename}" CASCADE;`);
      }
    }
  },

  // Generate test user with hashed password
  async createTestUser(overrides = {}) {
    const bcrypt = require('bcryptjs');
    const defaultUser = {
      email: 'no1@malatang.com',
      password: await bcrypt.hash('no1malatang', 10),
      name: 'No1 Malatang',
    };

    return global.testDb.user.create({
      data: { ...defaultUser, ...overrides },
    });
  },

  // Generate test property
  async createTestProperty(overrides = {}) {
    const defaultProperty = {
      address: '123 Test Street',
      suburb: 'Test Suburb',
      postcode: '2000',
      price: 800000,
      propertyType: 'house',
      bedrooms: 3,
      bathrooms: 2,
      description: 'Test property description',
      features: ['parking', 'garden'],
      images: ['test-image.jpg'],
    };

    return global.testDb.property.create({
      data: { ...defaultProperty, ...overrides },
    });
  },

  // Generate JWT token for testing
  generateTestToken(userId) {
    const jwt = require('jsonwebtoken');
    return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '1h' });
  },

  // Mock external API responses
  mockExternalAPIs() {
    // Mock geocoding service
    jest.mock('../../src/utils/geocodingService', () => ({
      geocodeAddress: jest.fn().mockResolvedValue({
        latitude: -33.8688,
        longitude: 151.2093,
        formattedAddress: 'Sydney NSW, Australia',
        accuracy: 'ROOFTOP',
      }),
      geocodeMultiple: jest.fn().mockResolvedValue([]),
      testConnection: jest.fn().mockResolvedValue(true),
    }));

    // Mock map utils
    jest.mock('../../src/utils/mapUtils', () => ({
      generateGoogleMapsEmbedURL: jest.fn().mockReturnValue('https://test-map-url.com'),
      getAccurateCoordinates: jest.fn().mockResolvedValue({
        latitude: -33.8688,
        longitude: 151.2093,
      }),
      generatePropertyMapURL: jest.fn().mockResolvedValue('https://test-map-url.com'),
    }));
  },
};

// Setup hooks
beforeAll(async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  // Connect to test database
  await global.testDb.$connect();

  // Mock external APIs
  global.testUtils.mockExternalAPIs();
});

beforeEach(async () => {
  // Clean database before each test
  await global.testUtils.cleanDatabase();
});

afterAll(async () => {
  // Cleanup after all tests
  await global.testUtils.cleanDatabase();
  await global.testDb.$disconnect();
});

// Global error handler for uncaught test errors
process.on('unhandledRejection', (err) => {
  console.error('Unhandled Promise Rejection in tests:', err);
});

process.on('uncaughtException', (err) => {
  console.error('Uncaught Exception in tests:', err);
});
