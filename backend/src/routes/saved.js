const express = require('express');
const router = express.Router();
const { prisma } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');
const ApiResponse = require('../utils/apiResponse');

/**
 * @swagger
 * tags:
 *   name: Saved Properties
 *   description: Endpoints for saving, updating, and retrieving saved properties
 */

/**
 * @swagger
 * /api/saved:
 *   post:
 *     summary: Save a property to the user's list
 *     tags: [Saved Properties]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       description: Property ID and optional notes
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               propertyId:
 *                 type: string
 *                 example: "abc123"
 *               notes:
 *                 type: string
 *                 example: "Nice backyard"
 *     responses:
 *       201:
 *         description: Property saved successfully
 *       400:
 *         description: Missing or invalid property ID
 *       404:
 *         description: Property not found
 *       409:
 *         description: Property already saved
 */

// Save a property
router.post('/', authenticateToken, async (req, res, next) => {
  try {
    const { propertyId, notes } = req.body;

    if (!propertyId) {
      return ApiResponse.error(res, 'Property ID required', 400);
    }

    // Check if property exists
    const property = await prisma.property.findUnique({
      where: { id: propertyId },
    });

    if (!property) {
      return ApiResponse.error(res, 'Property not found', 404);
    }

    // Check if already saved
    const existingSave = await prisma.savedProperty.findUnique({
      where: {
        userId_propertyId: {
          userId: req.user.id,
          propertyId,
        },
      },
    });

    if (existingSave) {
      return ApiResponse.error(res, 'Property already saved', 409);
    }

    // Create saved property
    const savedProperty = await prisma.savedProperty.create({
      data: {
        userId: req.user.id,
        propertyId,
        notes: notes?.trim() || null,
      },
      include: {
        property: true,
      },
    });

    // Track save interaction
    await prisma.userInteraction.create({
      data: {
        userId: req.user.id,
        propertyId,
        interactionType: 'SAVE',
      },
    });

    ApiResponse.success(res, { savedProperty }, 'Property saved successfully', 201);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/saved:
 *   get:
 *     summary: Get all saved properties for the logged-in user
 *     tags: [Saved Properties]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *         description: Number of results per page
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [savedAt, price, bedrooms, bathrooms, suburb]
 *         description: Field to sort by
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *         description: Sort order
 *     responses:
 *       200:
 *         description: List of saved properties with pagination
 */

// Get user's saved properties
router.get('/', authenticateToken, async (req, res, next) => {
  try {
    const { page = 1, limit = 20, sortBy = 'savedAt', sortOrder = 'desc' } = req.query;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const take = parseInt(limit);

    // Validate sort parameters
    const validSortFields = ['savedAt', 'price', 'bedrooms', 'bathrooms', 'suburb'];
    const sortField = validSortFields.includes(sortBy) ? sortBy : 'savedAt';
    const order = sortOrder.toLowerCase() === 'asc' ? 'asc' : 'desc';

    let orderBy = {};
    if (sortField === 'savedAt') {
      orderBy = { savedAt: order };
    } else {
      orderBy = { property: { [sortField]: order } };
    }

    const [savedProperties, total] = await Promise.all([
      prisma.savedProperty.findMany({
        where: { userId: req.user.id },
        include: {
          property: true,
        },
        orderBy,
        skip,
        take,
      }),
      prisma.savedProperty.count({
        where: { userId: req.user.id },
      }),
    ]);

    const totalPages = Math.ceil(total / take);

    ApiResponse.success(res, {
      savedProperties,
      pagination: {
        page: parseInt(page),
        limit: take,
        total,
        totalPages,
        hasNext: parseInt(page) < totalPages,
        hasPrev: parseInt(page) > 1,
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/saved/{propertyId}:
 *   delete:
 *     summary: Remove a property from the saved list
 *     tags: [Saved Properties]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: propertyId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the property to remove
 *     responses:
 *       200:
 *         description: Property unsaved successfully
 *       404:
 *         description: Saved property not found
 */

// Remove saved property
router.delete('/:propertyId', authenticateToken, async (req, res, next) => {
  try {
    const { propertyId } = req.params;

    // Check if property is saved by user
    const savedProperty = await prisma.savedProperty.findUnique({
      where: {
        userId_propertyId: {
          userId: req.user.id,
          propertyId,
        },
      },
    });

    if (!savedProperty) {
      return ApiResponse.error(res, 'Saved property not found', 404);
    }

    await prisma.savedProperty.delete({
      where: {
        userId_propertyId: {
          userId: req.user.id,
          propertyId,
        },
      },
    });

    // Track unsave interaction
    await prisma.userInteraction.create({
      data: {
        userId: req.user.id,
        propertyId,
        interactionType: 'UNSAVE',
      },
    });

    ApiResponse.success(res, null, 'Property removed from saved list');
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/saved/check/{propertyId}:
 *   get:
 *     summary: Check if a property is saved by the user
 *     tags: [Saved Properties]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: propertyId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the property to check
 *     responses:
 *       200:
 *         description: Check completed
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 isSaved:
 *                   type: boolean
 *                 savedProperty:
 *                   type: object
 *                   nullable: true
 */

// Check if a specific property is saved by user
router.get('/check/:propertyId', authenticateToken, async (req, res, next) => {
  try {
    const { propertyId } = req.params;

    const savedProperty = await prisma.savedProperty.findUnique({
      where: {
        userId_propertyId: {
          userId: req.user.id,
          propertyId,
        },
      },
    });

    ApiResponse.success(res, {
      isSaved: !!savedProperty,
      savedProperty: savedProperty || null,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/saved/{propertyId}:
 *   put:
 *     summary: Update notes for a saved property
 *     tags: [Saved Properties]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: propertyId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the saved property
 *     requestBody:
 *       description: New notes to attach
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               notes:
 *                 type: string
 *                 example: "Updated inspection date"
 *     responses:
 *       200:
 *         description: Notes updated
 *       404:
 *         description: Saved property not found
 */

// Update saved property notes
router.put('/:propertyId', authenticateToken, async (req, res, next) => {
  try {
    const { propertyId } = req.params;
    const { notes } = req.body;

    // Check if property is saved by user
    const savedProperty = await prisma.savedProperty.findUnique({
      where: {
        userId_propertyId: {
          userId: req.user.id,
          propertyId,
        },
      },
      include: {
        property: true,
      },
    });

    if (!savedProperty) {
      return ApiResponse.error(res, 'Saved property not found', 404);
    }

    const updatedSavedProperty = await prisma.savedProperty.update({
      where: {
        userId_propertyId: {
          userId: req.user.id,
          propertyId,
        },
      },
      data: {
        notes: notes?.trim() || null,
      },
      include: {
        property: true,
      },
    });

    ApiResponse.success(res, { savedProperty: updatedSavedProperty }, 'Notes updated successfully');
  } catch (error) {
    next(error);
  }
});

module.exports = router;
