/**
 * Test Database Seed File
 * Provides consistent test data for integration and API tests
 */
const testDataFactory = require('../helpers/testDataFactory');
const { PrismaClient } = require('@prisma/client');

// Use global.testDb if available (when run through Jest), otherwise create new client
const prisma = global.testDb || new PrismaClient();
async function seedTestData() {
  try {
    // Clear existing test data
    await clearTestData();

    // Seed test data
    const testSuburbs = await seedTestSuburbs();
    const testProperties = await seedTestProperties(testSuburbs);
    const testUsers = await seedTestUsers();
    await seedTestInteractions(testUsers, testProperties);
    await seedTestSavedProperties(testUsers, testProperties);

    return {
      suburbs: testSuburbs,
      properties: testProperties,
      users: testUsers,
    };
  } catch (error) {
    console.error('Test DB Seeding Error:', error);
    throw error;
  }
}

async function clearTestData() {
  // Clear in this order due to foreign key constraints
  await prisma.userInteraction.deleteMany({});
  await prisma.savedProperty.deleteMany({});
  await prisma.userPreferences.deleteMany({});
  await prisma.property.deleteMany({});
  await prisma.user.deleteMany({});
  await prisma.suburb.deleteMany({});
}

async function seedTestSuburbs() {
  const suburbsData = [
    testDataFactory.createSuburb({
      name: 'Test Sydney',
      postcode: '2000',
      medianHousePrice: 1200000,
      medianUnitPrice: 800000,
      latitude: -33.8688,
      longitude: 151.2093,
    }),
    testDataFactory.createSuburb({
      name: 'Test Newtown',
      postcode: '2042',
      medianHousePrice: 900000,
      medianUnitPrice: 600000,
      latitude: -33.8988,
      longitude: 151.1793,
    }),
    testDataFactory.createSuburb({
      name: 'Test Bondi',
      postcode: '2026',
      medianHousePrice: 1500000,
      medianUnitPrice: 1000000,
      latitude: -33.8915,
      longitude: 151.2767,
    }),
    testDataFactory.createSuburb({
      name: 'Test Parramatta',
      postcode: '2150',
      medianHousePrice: 700000,
      medianUnitPrice: 500000,
      latitude: -33.8175,
      longitude: 151.0042,
    }),
    testDataFactory.createSuburb({
      name: 'Test Manly',
      postcode: '2095',
      medianHousePrice: 1100000,
      medianUnitPrice: 750000,
      latitude: -33.7969,
      longitude: 151.284,
    }),
  ];

  const suburbs = [];
  for (const suburbData of suburbsData) {
    const suburb = await prisma.suburb.upsert({
      where: { name: suburbData.name },
      update: suburbData,
      create: suburbData,
    });
    suburbs.push(suburb);
  }

  return suburbs;
}

async function seedTestProperties(suburbs) {
  const properties = [];

  for (const suburb of suburbs) {
    // Create 3-5 properties per suburb
    const propertyCount = Math.floor(Math.random() * 3) + 3;

    for (let i = 0; i < propertyCount; i++) {
      const propertyData = testDataFactory.createProperty({
        suburb: suburb.name,
        postcode: suburb.postcode,
        address: `${10 + i} ${suburb.name} Street`,
        latitude: suburb.latitude + (Math.random() - 0.5) * 0.01,
        longitude: suburb.longitude + (Math.random() - 0.5) * 0.01,
      });

      const property = await prisma.property.create({ data: propertyData });
      properties.push(property);
    }
  }

  return properties;
}

async function seedTestUsers() {
  const users = [];

  // Create users with different personas for testing
  const userPersonas = [
    {
      email: 'test.professional@example.com',
      name: 'Test Professional',
      preferences: {
        minPrice: 600000,
        maxPrice: 1200000,
        preferredSuburbs: ['Test Sydney', 'Test Newtown'],
        propertyTypes: ['apartment'],
        minBedrooms: 1,
        maxBedrooms: 2,
        transportProximityEnabled: true,
        transportProximityMax: 2.0,
      },
    },
    {
      email: 'test.family@example.com',
      name: 'Test Family',
      preferences: {
        minPrice: 800000,
        maxPrice: 1500000,
        preferredSuburbs: ['Test Manly', 'Test Parramatta'],
        propertyTypes: ['house', 'townhouse'],
        minBedrooms: 3,
        maxBedrooms: 4,
        schoolProximityEnabled: true,
        schoolProximityMax: 2.0,
      },
    },
    {
      email: 'test.investor@example.com',
      name: 'Test Investor',
      preferences: {
        minPrice: 500000,
        maxPrice: 1000000,
        preferredSuburbs: ['Test Parramatta', 'Test Newtown'],
        propertyTypes: ['apartment', 'townhouse'],
        minBedrooms: 1,
        maxBedrooms: 3,
        rentalYieldEnabled: true,
        rentalYieldMin: 5.0,
        capitalGrowthPotentialEnabled: true,
        capitalGrowthPotentialMin: 6.0,
      },
    },
  ];

  for (const persona of userPersonas) {
    const userData = await testDataFactory.createUser({
      email: persona.email,
      name: persona.name,
    });

    const user = await prisma.user.create({
      data: userData,
    });

    // Create user preferences
    const preferencesData = testDataFactory.createUserPreferences(user.id, persona.preferences);
    await prisma.userPreferences.create({
      data: preferencesData,
    });

    users.push(user);
  }

  return users;
}

async function seedTestInteractions(users, properties) {
  for (const user of users) {
    // Create search interactions
    for (let i = 0; i < 3; i++) {
      const interactionData = testDataFactory.createUserInteraction(user.id, null, {
        interactionType: 'SEARCH',
        metadata: { searchQuery: `test search ${i + 1}` },
      });
      await prisma.userInteraction.create({ data: interactionData });
    }

    // Create view interactions
    const propertiesToView = properties.slice(0, 5); // View first 5 properties
    for (const property of propertiesToView) {
      const interactionData = testDataFactory.createUserInteraction(user.id, property.id, {
        interactionType: 'VIEW',
      });
      await prisma.userInteraction.create({ data: interactionData });
    }

    // Create filter interactions
    const filterData = testDataFactory.createUserInteraction(user.id, null, {
      interactionType: 'FILTER',
      metadata: {
        filters: {
          minPrice: 600000,
          maxPrice: 1000000,
          propertyType: 'apartment',
        },
      },
    });
    await prisma.userInteraction.create({ data: filterData });
  }
}

async function seedTestSavedProperties(users, properties) {
  for (let i = 0; i < users.length; i++) {
    const user = users[i];
    const propertiesToSave = properties.slice(i * 2, i * 2 + 2); // Each user saves 2 properties

    for (const property of propertiesToSave) {
      const savedData = testDataFactory.createSavedProperty(user.id, property.id, {
        notes: `Test notes for ${property.address}`,
      });

      try {
        await prisma.savedProperty.create({ data: savedData });

        // Also create a SAVE interaction
        const interactionData = testDataFactory.createUserInteraction(user.id, property.id, {
          interactionType: 'SAVE',
        });
        await prisma.userInteraction.create({ data: interactionData });
      } catch (error) {
        // Skip if already exists
        if (error.code !== 'P2002') {
          console.warn(`Warning: Could not save property for ${user.name}: ${error.message}`);
        }
      }
    }
  }
}

// Run seeding if called directly
if (require.main === module) {
  seedTestData()
    .then(() => {
      process.exit(0);
    })
    .catch((error) => {
      console.error('Test DB Seeding Error:', error);
      process.exit(1);
    });
}

module.exports = {
  seedTestData,
  clearTestData,
};
