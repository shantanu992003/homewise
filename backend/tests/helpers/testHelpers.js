/**
 * Common Test Helper Utilities
 * tests/helpers/testHelpers.js
 *
 * Provides reusable testing utilities and assertion helpers
 */

const jwt = require('jsonwebtoken');
const testDataFactory = require('./testDataFactory');

class TestHelpers {
  /**
   * Database Helper Methods
   */

  // Get user count in database
  static async getUserCount() {
    return await global.testDb.user.count();
  }

  // Get property count in database
  static async getPropertyCount() {
    return await global.testDb.property.count();
  }

  // Check if user exists by email
  static async userExists(email) {
    const user = await global.testDb.user.findUnique({
      where: { email },
    });
    return !!user;
  }

  // Check if property exists by address
  static async propertyExists(address) {
    const property = await global.testDb.property.findFirst({
      where: { address },
    });
    return !!property;
  }

  // Create complete user with preferences
  static async createCompleteUser(overrides = {}) {
    const userData = await testDataFactory.createUser(overrides);
    const user = await global.testDb.user.create({ data: userData });

    const preferences = await global.testDb.userPreferences.create({
      data: testDataFactory.createUserPreferences(user.id),
    });

    return { user, preferences };
  }

  // Create property with suburb
  static async createPropertyWithSuburb(propertyOverrides = {}, suburbOverrides = {}) {
    const suburbData = testDataFactory.createSuburb(suburbOverrides);
    const suburb = await global.testDb.suburb.create({ data: suburbData });

    const propertyData = testDataFactory.createProperty({
      suburb: suburb.name,
      postcode: suburb.postcode,
      ...propertyOverrides,
    });
    const property = await global.testDb.property.create({ data: propertyData });

    return { property, suburb };
  }

  // Create interaction chain (search -> view -> save)
  static async createInteractionChain(userId, propertyId) {
    const interactions = [];

    // Search interaction
    const searchData = testDataFactory.createUserInteraction(userId, null, {
      interactionType: 'SEARCH',
      metadata: { searchQuery: 'test property search' },
    });
    interactions.push(await global.testDb.userInteraction.create({ data: searchData }));

    // View interaction
    const viewData = testDataFactory.createUserInteraction(userId, propertyId, {
      interactionType: 'VIEW',
    });
    interactions.push(await global.testDb.userInteraction.create({ data: viewData }));

    // Save interaction
    const saveData = testDataFactory.createUserInteraction(userId, propertyId, {
      interactionType: 'SAVE',
    });
    interactions.push(await global.testDb.userInteraction.create({ data: saveData }));

    // Create saved property record
    const savedPropertyData = testDataFactory.createSavedProperty(userId, propertyId);
    const savedProperty = await global.testDb.savedProperty.create({ data: savedPropertyData });

    return { interactions, savedProperty };
  }

  /**
   * Authentication Helper Methods
   */

  // Create authenticated user and return user + token
  static async createAuthenticatedUser(userOverrides = {}) {
    const userData = await testDataFactory.createUser(userOverrides);
    const user = await global.testDb.user.create({ data: userData });
    const token = this.generateValidToken(user.id);

    return { user, token };
  }

  // Generate valid JWT token
  static generateValidToken(userId, expiresIn = '1h') {
    return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn });
  }

  // Generate expired JWT token
  static generateExpiredToken(userId) {
    return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '-1h' });
  }

  // Generate malformed token
  static generateMalformedToken() {
    return 'invalid.token.format';
  }

  // Extract user ID from token
  static extractUserIdFromToken(token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      return decoded.userId;
    } catch (error) {
      return null;
    }
  }
}

module.exports = TestHelpers;
