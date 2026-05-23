const express = require('express');
const router = express.Router();
const { prisma } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');
const ApiResponse = require('../utils/apiResponse');

/**
 * @swagger
 * tags:
 *   name: Users
 *   description: User profile and preferences
 */

/**
 * @swagger
 * /api/users/profile:
 *   get:
 *     summary: Get the authenticated user's profile
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User profile retrieved successfully
 *       404:
 *         description: User not found
 */

// Get user profile
router.get('/profile', authenticateToken, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: {
        preferences: true,
      },
    });

    if (!user) {
      return ApiResponse.error(res, 'User not found', 404);
    }

    const { password: _, ...userResponse } = user;
    ApiResponse.success(res, { user: userResponse });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/users/profile:
 *   put:
 *     summary: Update the authenticated user's profile
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               email:
 *                 type: string
 *     responses:
 *       200:
 *         description: Profile updated successfully
 *       400:
 *         description: Invalid input
 *       409:
 *         description: Email already in use
 */

// Update user profile
router.put('/profile', authenticateToken, async (req, res, next) => {
  try {
    const { name, email } = req.body;

    // Basic validation
    if (!name && !email) {
      return ApiResponse.error(res, 'At least one field (name or email) is required', 400);
    }

    if (email && typeof email !== 'string') {
      return ApiResponse.error(res, 'Email must be a string', 400);
    }

    if (name && (typeof name !== 'string' || name.length < 2)) {
      return ApiResponse.error(res, 'Name must be at least 2 characters', 400);
    }

    // Check if email is already taken by another user
    if (email && email !== req.user.email) {
      const existingUser = await prisma.user.findUnique({ where: { email } });
      if (existingUser) {
        return ApiResponse.error(res, 'Email already in use', 409);
      }
    }

    const updatedUser = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        ...(name && { name }),
        ...(email && { email }),
      },
    });

    const { password: _, ...userResponse } = updatedUser;
    ApiResponse.success(res, { user: userResponse }, 'Profile updated successfully');
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/users/preferences:
 *   get:
 *     summary: Get user preferences
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Preferences retrieved successfully
 */

// Get user preferences
router.get('/preferences', authenticateToken, async (req, res, next) => {
  try {
    let preferences = await prisma.userPreferences.findUnique({
      where: { userId: req.user.id },
    });

    // Create default preferences if none exist
    if (!preferences) {
      preferences = await prisma.userPreferences.create({
        data: {
          userId: req.user.id,
          minPrice: null,
          maxPrice: null,
          preferredSuburbs: [],
          propertyTypes: [],
          minBedrooms: null,
          maxBedrooms: null,
        },
      });
    }

    ApiResponse.success(res, { preferences });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/users/preferences:
 *   put:
 *     summary: Update user preferences
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               section:
 *                 type: string
 *               minPrice:
 *                 type: number
 *               maxPrice:
 *                 type: number
 *               preferredSuburbs:
 *                 type: array
 *                 items:
 *                   type: string
 *               propertyTypes:
 *                 type: array
 *                 items:
 *                   type: string
 *               minBedrooms:
 *                 type: number
 *               maxBedrooms:
 *                 type: number
 *               rentalYieldEnabled:
 *                 type: boolean
 *               rentalYieldMin:
 *                 type: number
 *               capitalGrowthPotentialEnabled:
 *                 type: boolean
 *               capitalGrowthPotentialMin:
 *                 type: number
 *               schoolProximityEnabled:
 *                 type: boolean
 *               schoolProximityMax:
 *                 type: number
 *               transportProximityEnabled:
 *                 type: boolean
 *               transportProximityMax:
 *                 type: number
 *     responses:
 *       200:
 *         description: Preferences updated successfully
 *       400:
 *         description: Invalid input
 */

// Update user preferences (enhanced partial updates)
router.put('/preferences', authenticateToken, async (req, res, next) => {
  try {
    const {
      section,
      minPrice,
      maxPrice,
      preferredSuburbs,
      propertyTypes,
      minBedrooms,
      maxBedrooms,
      rentalYieldEnabled,
      rentalYieldMin,
      capitalGrowthPotentialEnabled,
      capitalGrowthPotentialMin,
      schoolProximityEnabled,
      schoolProximityMax,
      transportProximityEnabled,
      transportProximityMax,
    } = req.body;

    // Section-specific validation
    if (section === 'basic') {
      // Validate only basic preferences
      if (minPrice !== undefined && (typeof minPrice !== 'number' || minPrice < 0)) {
        return ApiResponse.error(res, 'minPrice must be a positive number', 400);
      }
      if (maxPrice !== undefined && (typeof maxPrice !== 'number' || maxPrice < 0)) {
        return ApiResponse.error(res, 'maxPrice must be a positive number', 400);
      }
      if (minPrice && maxPrice && minPrice > maxPrice) {
        return ApiResponse.error(res, 'Minimum price cannot be greater than maximum price', 400);
      }
      if (minBedrooms !== undefined && (typeof minBedrooms !== 'number' || minBedrooms < 0)) {
        return ApiResponse.error(res, 'minBedrooms must be a positive number', 400);
      }
      if (maxBedrooms !== undefined && (typeof maxBedrooms !== 'number' || maxBedrooms < 0)) {
        return ApiResponse.error(res, 'maxBedrooms must be a positive number', 400);
      }
      if (minBedrooms && maxBedrooms && minBedrooms > maxBedrooms) {
        return ApiResponse.error(
          res,
          'Minimum bedrooms cannot be greater than maximum bedrooms',
          400
        );
      }
    }

    // Build update object with only provided fields
    const updateData = {};

    // Basic preferences
    if (minPrice !== undefined) updateData.minPrice = minPrice;
    if (maxPrice !== undefined) updateData.maxPrice = maxPrice;
    if (preferredSuburbs !== undefined) updateData.preferredSuburbs = preferredSuburbs;
    if (propertyTypes !== undefined) updateData.propertyTypes = propertyTypes;
    if (minBedrooms !== undefined) updateData.minBedrooms = minBedrooms;
    if (maxBedrooms !== undefined) updateData.maxBedrooms = maxBedrooms;

    // Advanced preferences
    if (rentalYieldEnabled !== undefined) updateData.rentalYieldEnabled = rentalYieldEnabled;
    if (rentalYieldMin !== undefined) updateData.rentalYieldMin = rentalYieldMin;
    if (capitalGrowthPotentialEnabled !== undefined)
      updateData.capitalGrowthPotentialEnabled = capitalGrowthPotentialEnabled;
    if (capitalGrowthPotentialMin !== undefined)
      updateData.capitalGrowthPotentialMin = capitalGrowthPotentialMin;
    if (schoolProximityEnabled !== undefined)
      updateData.schoolProximityEnabled = schoolProximityEnabled;
    if (schoolProximityMax !== undefined) updateData.schoolProximityMax = schoolProximityMax;
    if (transportProximityEnabled !== undefined)
      updateData.transportProximityEnabled = transportProximityEnabled;
    if (transportProximityMax !== undefined)
      updateData.transportProximityMax = transportProximityMax;

    // Validate arrays if provided
    if (preferredSuburbs && !Array.isArray(preferredSuburbs)) {
      return ApiResponse.error(res, 'preferredSuburbs must be an array', 400);
    }
    if (propertyTypes && !Array.isArray(propertyTypes)) {
      return ApiResponse.error(res, 'propertyTypes must be an array', 400);
    }

    const preferences = await prisma.userPreferences.upsert({
      where: { userId: req.user.id },
      update: updateData,
      create: {
        userId: req.user.id,
        minPrice: minPrice || null,
        maxPrice: maxPrice || null,
        preferredSuburbs: preferredSuburbs || [],
        propertyTypes: propertyTypes || [],
        minBedrooms: minBedrooms || null,
        maxBedrooms: maxBedrooms || null,
        rentalYieldEnabled: rentalYieldEnabled || false,
        rentalYieldMin: rentalYieldMin || null,
        capitalGrowthPotentialEnabled: capitalGrowthPotentialEnabled || false,
        capitalGrowthPotentialMin: capitalGrowthPotentialMin || null,
        schoolProximityEnabled: schoolProximityEnabled || false,
        schoolProximityMax: schoolProximityMax || null,
        transportProximityEnabled: transportProximityEnabled || false,
        transportProximityMax: transportProximityMax || null,
      },
    });

    ApiResponse.success(
      res,
      { preferences },
      `${section ? section.charAt(0).toUpperCase() + section.slice(1) + ' p' : 'P'}references updated successfully`
    );
  } catch (error) {
    next(error);
  }
});

module.exports = router;
