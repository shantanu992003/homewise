/**
 * Test Data Factories
 * Provides consistent test data generation for all test scenarios
 */

const bcrypt = require('bcryptjs');

class TestDataFactory {
  constructor() {
    this.userCounter = 0;
    this.propertyCounter = 0;
    this.suburbCounter = 0;
  }

  // User Factory
  async createUser(overrides = {}) {
    this.userCounter++;
    const defaultUser = {
      email: `No${this.userCounter}@malatang.com`,
      password: await bcrypt.hash('no1malatang', 10),
      name: `No${this.userCounter} Malatang`,
    };

    return { ...defaultUser, ...overrides };
  }

  // User Preferences Factory
  createUserPreferences(userId, overrides = {}) {
    const defaultPreferences = {
      userId,
      minPrice: 500000,
      maxPrice: 1200000,
      preferredSuburbs: ['Sydney', 'Newtown'],
      propertyTypes: ['house', 'apartment'],
      minBedrooms: 2,
      maxBedrooms: 4,
      rentalYieldEnabled: false,
      rentalYieldMin: null,
      capitalGrowthPotentialEnabled: false,
      capitalGrowthPotentialMin: null,
      schoolProximityEnabled: false,
      schoolProximityMax: null,
      transportProximityEnabled: true,
      transportProximityMax: 2.0,
    };

    return { ...defaultPreferences, ...overrides };
  }

  // Property Factory
  createProperty(overrides = {}) {
    this.propertyCounter++;
    const defaultProperty = {
      address: `${this.propertyCounter} Test Street`,
      suburb: 'Test Suburb',
      postcode: '2000',
      price: Math.floor(Math.random() * 1000000) + 500000,
      propertyType: this.randomChoice(['house', 'apartment', 'townhouse']),
      bedrooms: Math.floor(Math.random() * 4) + 1,
      bathrooms: Math.floor(Math.random() * 3) + 1,
      carSpaces: Math.floor(Math.random() * 3),
      landSize: Math.floor(Math.random() * 500) + 200,
      description: `Test property ${this.propertyCounter} description`,
      features: this.randomFeatures(),
      images: [`test-image-${this.propertyCounter}.jpg`],
      capitalGrowthPotential: Math.random() * 10,
      rentalYield: Math.random() * 8,
      schoolProximity: Math.random() * 5,
      transportProximity: Math.random() * 3,
      latitude: -33.8688 + (Math.random() - 0.5) * 0.1,
      longitude: 151.2093 + (Math.random() - 0.5) * 0.1,
    };

    return { ...defaultProperty, ...overrides };
  }

  // Suburb Factory
  createSuburb(overrides = {}) {
    this.suburbCounter++;
    const defaultSuburb = {
      name: `Test Suburb ${this.suburbCounter}`,
      postcode: `200${this.suburbCounter}`,
      state: 'NSW',
      description: `Test suburb ${this.suburbCounter} description`,
      medianHousePrice: Math.floor(Math.random() * 1000000) + 800000,
      medianUnitPrice: Math.floor(Math.random() * 600000) + 400000,
      population: Math.floor(Math.random() * 50000) + 10000,
      schoolRating: Math.random() * 10,
      transportScore: Math.random() * 10,
      amenityScore: Math.random() * 10,
      crimeRate: Math.random() * 5,
      unemploymentRate: Math.random() * 10,
      latitude: -33.8688 + (Math.random() - 0.5) * 0.5,
      longitude: 151.2093 + (Math.random() - 0.5) * 0.5,
    };

    return { ...defaultSuburb, ...overrides };
  }

  // User Interaction Factory
  createUserInteraction(userId, propertyId = null, overrides = {}) {
    const defaultInteraction = {
      userId,
      propertyId,
      interactionType: this.randomChoice(['VIEW', 'SAVE', 'UNSAVE', 'COMPARE', 'FILTER', 'SEARCH']),
      timestamp: new Date(),
      metadata: propertyId ? null : { searchQuery: 'test search' },
    };

    return { ...defaultInteraction, ...overrides };
  }

  // Saved Property Factory
  createSavedProperty(userId, propertyId, overrides = {}) {
    const defaultSavedProperty = {
      userId,
      propertyId,
      notes: 'Test saved property notes',
      savedAt: new Date(),
    };

    return { ...defaultSavedProperty, ...overrides };
  }

  // Authentication Factory
  createAuthPayload(overrides = {}) {
    const defaultPayload = {
      email: `No${Date.now()}@auth.com`,
      password: 'no1malatang',
      name: 'Auth Test User',
    };

    return { ...defaultPayload, ...overrides };
  }

  // Registration with Preferences Factory
  createRegistrationPayload(overrides = {}) {
    const basePayload = this.createAuthPayload();
    const defaultRegistration = {
      ...basePayload,
      preferences: {
        minPrice: 600000,
        maxPrice: 1000000,
        preferredSuburbs: ['Sydney'],
        propertyTypes: ['apartment'],
        minBedrooms: 1,
        maxBedrooms: 2,
      },
    };

    return { ...defaultRegistration, ...overrides };
  }

  // Search Query Factory
  createSearchQuery(overrides = {}) {
    const defaultQuery = {
      query: 'test property',
      suburb: 'Sydney',
      minPrice: 500000,
      maxPrice: 1000000,
      propertyType: 'apartment',
      minBedrooms: 2,
      maxBedrooms: 3,
      sortBy: 'price',
      sortOrder: 'asc',
      page: 1,
      limit: 10,
    };

    return { ...defaultQuery, ...overrides };
  }

  // Mock API Response Factory
  createApiResponse(success = true, data = null, message = 'Test message', overrides = {}) {
    const defaultResponse = {
      success,
      message,
      ...(data && { data }),
    };

    return { ...defaultResponse, ...overrides };
  }

  // Helper Methods
  randomChoice(array) {
    return array[Math.floor(Math.random() * array.length)];
  }

  // Generate random features for properties
  randomFeatures() {
    const allFeatures = [
      'parking',
      'garden',
      'pool',
      'gym',
      'balcony',
      'air_conditioning',
      'dishwasher',
    ];
    const numFeatures = Math.floor(Math.random() * 4) + 1;
    return allFeatures.sort(() => 0.5 - Math.random()).slice(0, numFeatures);
  }

  // Create multiple entities
  async createMultipleUsers(count, overrides = {}) {
    const users = [];
    for (let i = 0; i < count; i++) {
      users.push(await this.createUser({ ...overrides, email: `No${i + 1}@test.com` }));
    }
    return users;
  }

  // Create multiple properties
  createMultipleProperties(count, overrides = {}) {
    const properties = [];
    for (let i = 0; i < count; i++) {
      properties.push(this.createProperty(overrides));
    }
    return properties;
  }

  // Create multiple suburbs
  createMultipleSuburbs(count, overrides = {}) {
    const suburbs = [];
    for (let i = 0; i < count; i++) {
      suburbs.push(this.createSuburb({ ...overrides, name: `Test Suburb ${i + 1}` }));
    }
    return suburbs;
  }

  // Reset counters (useful for test isolation)
  resetCounters() {
    this.userCounter = 0;
    this.propertyCounter = 0;
    this.suburbCounter = 0;
  }
}

module.exports = new TestDataFactory();
