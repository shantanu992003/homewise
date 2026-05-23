const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { faker } = require('@faker-js/faker');
const USERS_PER_PERSONA = 10;
const { sydneySuburbs } = require('../src/utils/suburbData');
const {
  userPersonas,
  generateUserInteractions,
  createUserWithPersona,
} = require('../src/utils/userPersonas');
const { processNSWPropertyData } = require('../src/utils/nswDataReader');

/**
 * Clears all data from the database in the correct order to respect foreign key constraints
 * @async
 * @function clearDatabase
 * @returns {Promise<void>}
 */
async function clearDatabase() {
  // Clear in correct order due to foreign key constraints
  await prisma.userInteraction.deleteMany({});
  await prisma.savedProperty.deleteMany({});
  await prisma.userPreferences.deleteMany({});
  await prisma.property.deleteMany({});
  await prisma.user.deleteMany({});
  await prisma.suburb.deleteMany({});
}

/**
 * Seeds the database with Sydney suburb data in batches
 * @async
 * @function seedSuburbs
 * @returns {Promise<Array>} Array of created suburb records
 */
async function seedSuburbs() {
  const suburbs = [];
  for (const suburbData of sydneySuburbs) {
    suburbs.push(suburbData);
  }

  // Seed in batches
  for (let i = 0; i < suburbs.length; i += 10) {
    const batch = suburbs.slice(i, i + 10);
    await prisma.suburb.createMany({
      data: batch,
      skipDuplicates: true,
    });
  }
  return suburbs;
}

/**
 * Seeds the database with property listings for each suburb with realistic data
 * @async
 * @function seedProperties
 * @returns {Promise<Array>} Array of created property records
 */
async function seedProperties() {
  const suburbs = await prisma.suburb.findMany();
  const properties = [];

  // Import PropertyScraper just for the generation methods
  const PropertyScraper = require('../src/utils/propertyScraper');
  const scraper = new PropertyScraper();

  for (const suburb of suburbs) {
    // Determine number of properties based on suburb tier and size
    const propertyCounts = {
      // Premium areas - more properties due to high activity
      Sydney: 20,
      Bondi: 15,
      Paddington: 12,
      Mosman: 12,
      'Double Bay': 10,
      'Rose Bay': 10,
      Vaucluse: 8,
      Woollahra: 8,
      'Point Piper': 6,
      'Darling Point': 8,
      'Bellevue Hill': 8,
      'Palm Beach': 6,
      'Avalon Beach': 6,
      Killara: 8,

      // High value areas
      'Surry Hills': 15,
      Manly: 12,
      Chatswood: 12,
      'North Sydney': 10,
      'Neutral Bay': 10,
      Balmain: 10,
      Glebe: 10,
      Rozelle: 8,
      'Lane Cove': 8,
      Willoughby: 8,
      'Castle Hill': 12,
      'Baulkham Hills': 10,
      Cronulla: 10,
      'Bondi Junction': 12,
      Coogee: 10,
      Bronte: 8,
      Strathfield: 8,
      Rhodes: 8,
      Eastwood: 8,

      // Mid-tier areas
      Newtown: 10,
      Parramatta: 12,
      Hurstville: 10,
      Kogarah: 8,
      Ryde: 8,
      Marrickville: 10,
      Ashfield: 8,
      Canterbury: 8,
      Sutherland: 8,
      Miranda: 6,
      Hornsby: 8,
      Kellyville: 6,
      Rockdale: 6,
      Campsie: 6,

      // Affordable areas
      Blacktown: 8,
      Liverpool: 8,
      Auburn: 6,
      Bankstown: 8,
      Fairfield: 6,
      Cabramatta: 6,
      'Mount Druitt': 4,
      Penrith: 6,
      Campbelltown: 6,
      Granville: 4,
      Merrylands: 4,
      Lakemba: 4,
      Belmore: 4,
    };

    const propertyCount = propertyCounts[suburb.name] || 5; // Default minimum 5 per suburb

    // Generate properties directly without scraping
    const suburbProperties = scraper.generateFallbackProperties(
      suburb.name,
      suburb.postcode,
      propertyCount
    );

    // Add suburb reference and additional fields - NOTE: using suburb.name as string, not suburbId
    for (const property of suburbProperties) {
      properties.push({
        address: property.address,
        suburb: suburb.name,
        postcode: property.postcode,
        price: property.price,
        propertyType: property.propertyType,
        bedrooms: property.bedrooms,
        bathrooms: property.bathrooms,
        carSpaces: generateCarSpaces(property.propertyType),
        landSize: property.landSize,
        description: generatePropertyDescription(property, suburb),
        features: property.features,
        images: property.images,
        capitalGrowthPotential: generateCapitalGrowth(suburb.name),
        rentalYield: generateRentalYield(suburb.name, property.propertyType),
        schoolProximity: generateSchoolProximity(suburb.name),
        transportProximity: generateTransportProximity(suburb.name),
        latitude: generateNearbyCoordinate(suburb.latitude),
        longitude: generateNearbyCoordinate(suburb.longitude),
      });
    }
  }

  // Save properties in larger batches for better performance
  const batchSize = 50;
  for (let i = 0; i < properties.length; i += batchSize) {
    const batch = properties.slice(i, i + batchSize);
    await prisma.property.createMany({
      data: batch,
      skipDuplicates: true,
    });
  }

  return properties;
}

/**
 * Creates users based on predefined personas with realistic preferences
 * @async
 * @function seedUsers
 * @returns {Promise<Array>} Array of created user records with persona data
 */
async function seedUsers() {
  const users = [];

  for (const persona of userPersonas) {
    for (let i = 0; i < USERS_PER_PERSONA; i++) {
      try {
        const userData = await createUserWithPersona(persona);

        // Creates an unique email
        const uniqueEmail = `${persona.type}.${faker.string
          .alphanumeric(6)
          .toLowerCase()}@example.com`;

        // Append an index so names stay readable
        const uniqueName = `${persona.name} ${i + 1}`;

        // Create the user
        const user = await prisma.user.create({
          data: {
            email: uniqueEmail,
            password: userData.password,
            name: uniqueName,
          },
        });
        users.push({ ...user, persona });

        // Seed pref
        if (userData.preferences) {
          await prisma.userPreferences.create({
            data: { userId: user.id, ...userData.preferences },
          });
        }
      } catch (err) {
        console.error(`Error on ${persona.type} #${i + 1}:`, err.message);
      }
    }
  }

  return users;
}

/**
 * Generates realistic user interactions (views/saves) based on user personas
 * @async
 * @function seedInteractions
 * @param {Array} users - Array of user records with persona data
 * @returns {Promise<void>}
 */
async function seedInteractions(users) {
  const properties = await prisma.property.findMany();

  for (const user of users) {
    const interactions = generateUserInteractions(user.id, user.persona, properties);

    const batchSize = 100;
    for (let i = 0; i < interactions.length; i += batchSize) {
      await prisma.userInteraction.createMany({
        data: interactions.slice(i, i + batchSize),
        skipDuplicates: true,
      });
    }

    for (const ix of interactions.filter((i) => i.interactionType === 'SAVE')) {
      await prisma.savedProperty
        .create({
          data: {
            userId: user.id,
            propertyId: ix.propertyId,
            notes: generateSaveNote(user.persona.type),
          },
        })
        .catch((err) => {
          if (err.code !== 'P2002') console.warn('Save insert error:', err);
        });
    }
  }
}

// Helper functions
/**
 * Generates a realistic property description based on property details and suburb
 * @function generatePropertyDescription
 * @param {Object} property - Property object with type, bedrooms, bathrooms
 * @param {Object} suburb - Suburb object with name
 * @returns {string} Generated property description
 */
function generatePropertyDescription(property, suburb) {
  const templates = [
    `Beautiful ${property.propertyType} in the heart of ${suburb.name} featuring ${property.bedrooms} bedrooms and ${property.bathrooms} bathrooms. This well-positioned property offers excellent access to local amenities and transport.`,
    `Modern ${property.propertyType} located in sought-after ${suburb.name}. With ${property.bedrooms} bedrooms and quality finishes throughout, this property represents excellent value in a prime location.`,
    `Charming ${property.propertyType} in ${suburb.name} offering ${property.bedrooms} bedrooms and ${property.bathrooms} bathrooms. Perfect for those seeking lifestyle and convenience in this popular suburb.`,
    `Contemporary ${property.propertyType} positioned in ${suburb.name} with ${property.bedrooms} bedrooms. This property combines modern living with the character and amenities of this established area.`,
  ];

  return templates[Math.floor(Math.random() * templates.length)];
}

/**
 * Generates capital growth potential percentage based on suburb with realistic variations
 * @function generateCapitalGrowth
 * @param {string} suburbName - Name of the suburb
 * @returns {number} Capital growth percentage (with one decimal place)
 */
function generateCapitalGrowth(suburbName) {
  const growth = {
    Sydney: 8.5,
    Bondi: 7.5,
    Paddington: 7.0,
    Mosman: 8.0,
    'Surry Hills': 6.5,
    Manly: 6.0,
    Chatswood: 5.5,
    Parramatta: 5.0,
    Newtown: 5.0,
    Glebe: 4.5,
    Blacktown: 4.0,
    Liverpool: 3.5,
  };

  const baseGrowth = growth[suburbName] || 4.0;
  const variation = (Math.random() - 0.5) * 2; // -1 to +1
  return Math.round((baseGrowth + variation) * 10) / 10;
}

/**
 * Generates rental yield percentage based on suburb and property type
 * @function generateRentalYield
 * @param {string} suburbName - Name of the suburb
 * @param {string} propertyType - Type of property (apartment, house, etc.)
 * @returns {number} Rental yield percentage (with one decimal place)
 */
function generateRentalYield(suburbName, propertyType) {
  const baseYields = {
    Sydney: 3.0,
    Bondi: 3.5,
    Paddington: 3.2,
    Mosman: 2.8,
    'Surry Hills': 4.0,
    Manly: 3.8,
    Chatswood: 4.2,
    Parramatta: 4.8,
    Newtown: 4.5,
    Glebe: 4.3,
    Blacktown: 5.5,
    Liverpool: 5.8,
  };

  let thisYield = baseYields[suburbName] || 4.0;

  // Apartments typically yield higher than houses
  if (propertyType === 'apartment' || propertyType === 'studio') {
    thisYield += 0.5;
  } else if (propertyType === 'house' || propertyType === 'villa') {
    thisYield -= 0.3;
  }

  const variation = (Math.random() - 0.5) * 1; // -0.5 to +0.5
  return Math.round((thisYield + variation) * 10) / 10;
}

/**
 * Generates distance to nearest good school based on suburb
 * @function generateSchoolProximity
 * @param {string} suburbName - Name of the suburb
 * @returns {number} Distance to school in kilometers (with one decimal place)
 */
function generateSchoolProximity(suburbName) {
  // Distance to nearest good school in km
  const schoolProximity = {
    Sydney: 1.2,
    Bondi: 2.5,
    Paddington: 1.8,
    Mosman: 0.8,
    Chatswood: 0.5,
    'Lane Cove': 0.7,
    'Neutral Bay': 1.0,
    Manly: 1.5,
  };

  const baseDistance = schoolProximity[suburbName] || 2.0;
  const variation = Math.random() * 1.5; // 0 to 1.5km variation
  return Math.round((baseDistance + variation) * 10) / 10;
}

/**
 * Generates distance to nearest transport hub based on suburb
 * @function generateTransportProximity
 * @param {string} suburbName - Name of the suburb
 * @returns {number} Distance to transport in kilometers (with one decimal place)
 */
function generateTransportProximity(suburbName) {
  // Distance to transport hub in km
  const transportProximity = {
    Sydney: 0.3,
    'Surry Hills': 0.8,
    Newtown: 0.5,
    Parramatta: 0.2,
    Chatswood: 0.4,
    Liverpool: 0.3,
    Blacktown: 0.6,
    Manly: 1.2,
  };

  const baseDistance = transportProximity[suburbName] || 1.0;
  const variation = Math.random() * 0.8; // 0 to 0.8km variation
  return Math.round((baseDistance + variation) * 10) / 10;
}

/**
 * Generates a coordinate variation within approximately 2km of the base coordinate
 * @function generateNearbyCoordinate
 * @param {number} baseCoordinate - Base latitude or longitude coordinate
 * @returns {number} Coordinate with small random variation
 */
function generateNearbyCoordinate(baseCoordinate) {
  // Generate coordinate within ~2km of suburb center
  const variation = (Math.random() - 0.5) * 0.02; // ~2km variation
  return baseCoordinate + variation;
}

/**
 * Generates realistic save notes based on user persona type
 * @function generateSaveNote
 * @param {string} userType - Type of user persona
 * @returns {string} Random note appropriate for the user type
 */
function generateSaveNote(userType) {
  const notes = {
    young_professional: [
      'Love the location for work commute',
      'Great for entertaining friends',
      'Perfect size for me',
      'Good investment potential',
    ],
    young_family: [
      'Perfect for our growing family',
      'Love the school catchment',
      'Great backyard for kids',
      'Safe family neighborhood',
    ],
    affluent_couple: [
      'Excellent investment opportunity',
      'Love the prestige location',
      'Perfect for entertaining',
      'Great harbour views',
    ],
    first_home_buyer: [
      'Within our budget!',
      'Good starter home',
      'Love the area potential',
      'Perfect first property',
    ],
    downsizer: [
      'Low maintenance living',
      'Perfect size for retirement',
      'Great community feel',
      'Easy to manage',
    ],
    investor: [
      'Strong rental demand',
      'Good yield potential',
      'Excellent capital growth area',
      'Solid investment fundamentals',
    ],
  };

  const userNotes = notes[userType] || notes.young_professional;
  return userNotes[Math.floor(Math.random() * userNotes.length)];
}

/**
 * Generates realistic number of car spaces based on property type
 * @function generateCarSpaces
 * @param {string} propertyType - Type of property (studio, apartment, house, etc.)
 * @returns {number} Number of car spaces
 */
function generateCarSpaces(propertyType) {
  // Car spaces based on property type with realistic distribution
  const ranges = {
    studio: [0, 1], // Studios: 0-1 spaces
    apartment: [0, 2], // Apartments: 0-2 spaces
    townhouse: [1, 2], // Townhouses: 1-2 spaces
    house: [1, 3], // Houses: 1-3 spaces
    villa: [2, 4], // Villas: 2-4 spaces
  };

  const range = ranges[propertyType] || [1, 2]; // Default 1-2 spaces
  const min = range[0];
  const max = range[1];

  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Main seeding function that orchestrates the entire database seeding process
 * @async
 * @function main
 * @returns {Promise<void>}
 */
async function main() {
  try {
    await clearDatabase();
    const suburbs = await seedSuburbs();
    const nswReader = await processNSWPropertyData();
    const properties = nswReader.processedCount;
    const users = await seedUsers();
    await seedInteractions(users);
  } catch (error) {
    console.error('Seeding failed:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
