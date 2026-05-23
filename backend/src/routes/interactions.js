const express = require('express');
const router = express.Router();
const { prisma } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');
const ApiResponse = require('../utils/apiResponse');
const { getUserInteractions } = require('../services/Recommendation/utils/data');

/**
 * @swagger
 * tags:
 *   name: Interactions
 *   description: APIs for tracking user interactions such as search, save, view, compare, and more.
 */

/**
 * @swagger
 * /api/interactions/search:
 *   post:
 *     summary: Track a user’s search query or filter usage
 *     tags: [Interactions]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               searchQuery:
 *                 type: string
 *               filters:
 *                 type: object
 *     responses:
 *       200:
 *         description: Search tracked successfully
 *       400:
 *         description: Missing search query or filters
 */

// Track search queries
router.post('/search', authenticateToken, async (req, res, next) => {
  try {
    const { searchQuery, filters = {} } = req.body;

    if (!searchQuery && Object.keys(filters).length === 0) {
      return ApiResponse.error(res, 'Search query or filters required', 400);
    }

    // Store search interaction without propertyId (general search)
    const interaction = await prisma.userInteraction.create({
      data: {
        userId: req.user.id,
        propertyId: null,
        interactionType: 'SEARCH',
        metadata: {
          searchQuery,
          filters,
        },
      },
    });

    ApiResponse.success(res, { interaction }, 'Search tracked successfully');
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/interactions/save:
 *   post:
 *     summary: Track a property being saved by a user
 *     tags: [Interactions]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [propertyId]
 *             properties:
 *               propertyId:
 *                 type: string
 *     responses:
 *       200:
 *         description: Property save tracked successfully
 *       400:
 *         description: Property ID required
 */

// Track property saves
router.post('/save', authenticateToken, async (req, res, next) => {
  try {
    const { propertyId } = req.body;
    const userId = req.user.id;

    if (!propertyId) {
      return ApiResponse.error(res, 'Property ID required', 400);
    }

    // 1. Add interaction
    await prisma.userInteraction.create({
      data: {
        userId,
        propertyId,
        interactionType: 'SAVE',
      },
    });

    // 2. Add to saved_properties table
    await prisma.savedProperty.upsert({
      where: {
        userId_propertyId: {
          userId,
          propertyId,
        },
      },
      update: {}, // No-op if exists
      create: {
        userId,
        propertyId,
        notes: '',
      },
    });

    ApiResponse.success(res, {}, 'Property save tracked successfully');
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/interactions/view:
 *   post:
 *     summary: Track when a user views a property
 *     tags: [Interactions]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [propertyId]
 *             properties:
 *               propertyId:
 *                 type: string
 *     responses:
 *       200:
 *         description: Property view tracked successfully
 *       400:
 *         description: Property ID required
 *       404:
 *         description: Property not found
 */

// Track property views
router.post('/view', authenticateToken, async (req, res, next) => {
  try {
    const { propertyId } = req.body;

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

    // Check if the user viewed this same property within the last 5 minutes
    const recentView = await prisma.userInteraction.findFirst({
      where: {
        userId: req.user.id,
        propertyId,
        interactionType: 'VIEW',
        timestamp: {
          gte: new Date(Date.now() - 5 * 60 * 1000),
        },
      },
    });

    // Don't save the view we just recently saved it
    if (recentView) {
      return ApiResponse.success(res, { interaction: recentView }, 'View already tracked recently');
    }

    const interaction = await prisma.userInteraction.create({
      data: {
        userId: req.user.id,
        propertyId,
        interactionType: 'VIEW',
      },
    });

    const userId = req.user.id;

    await prisma.userInteraction.create({
      data: {
        userId,
        propertyId,
        interactionType: 'VIEW',
      },
    });
    const updatedInteractions = await getUserInteractions(userId); // returns full list

    res.json({ success: true, data: { interactions: updatedInteractions } });

    ApiResponse.success(res, { interaction }, 'Property view tracked successfully');
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/interactions/compare:
 *   post:
 *     summary: Track when a user compares multiple properties
 *     tags: [Interactions]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [propertyIds]
 *             properties:
 *               propertyIds:
 *                 type: array
 *                 items:
 *                   type: string
 *                 minItems: 2
 *     responses:
 *       200:
 *         description: Property comparison tracked successfully
 *       400:
 *         description: At least 2 property IDs required
 *       404:
 *         description: One or more properties not found
 */

// Track property comparisons
router.post('/compare', authenticateToken, async (req, res, next) => {
  try {
    const { propertyIds } = req.body;

    if (!propertyIds || !Array.isArray(propertyIds) || propertyIds.length < 2) {
      return ApiResponse.error(res, 'At least 2 property IDs required for comparison', 400);
    }

    // Check if all properties exist
    const properties = await prisma.property.findMany({
      where: { id: { in: propertyIds } },
    });

    if (properties.length !== propertyIds.length) {
      return ApiResponse.error(res, 'One or more properties not found', 404);
    }

    // Create compare interactions for each property
    const interactions = await Promise.all(
      propertyIds.map((propertyId) =>
        prisma.userInteraction.create({
          data: {
            userId: req.user.id,
            propertyId,
            interactionType: 'COMPARE',
            metadata: {
              comparedWith: propertyIds.filter((id) => id !== propertyId),
            },
          },
        })
      )
    );

    ApiResponse.success(res, { interactions }, 'Property comparison tracked successfully');
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/interactions/filter:
 *   post:
 *     summary: Track when a user applies filters
 *     tags: [Interactions]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [filters]
 *             properties:
 *               filters:
 *                 type: object
 *     responses:
 *       200:
 *         description: Filter usage tracked successfully
 *       400:
 *         description: Filters object required
 */

// Track filter usage
router.post('/filter', authenticateToken, async (req, res, next) => {
  try {
    const { filters } = req.body;

    if (!filters || Object.keys(filters).length === 0) {
      return ApiResponse.error(res, 'Filters object required', 400);
    }

    const interaction = await prisma.userInteraction.create({
      data: {
        userId: req.user.id,
        propertyId: null,
        interactionType: 'FILTER',
        metadata: { filters },
      },
    });

    ApiResponse.success(res, { interaction }, 'Filter usage tracked successfully');
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/interactions/history:
 *   get:
 *     summary: Get a paginated list of the user's interactions
 *     tags: [Interactions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: type
 *         in: query
 *         schema:
 *           type: string
 *           enum: [VIEW, SAVE, UNSAVE, COMPARE, FILTER, SEARCH]
 *         description: Filter by interaction type
 *       - name: page
 *         in: query
 *         schema:
 *           type: integer
 *           default: 1
 *       - name: limit
 *         in: query
 *         schema:
 *           type: integer
 *           default: 20
 *       - name: startDate
 *         in: query
 *         schema:
 *           type: string
 *           format: date
 *       - name: endDate
 *         in: query
 *         schema:
 *           type: string
 *           format: date
 *     responses:
 *       200:
 *         description: Interaction history retrieved successfully
 */

// Get user's interaction history
router.get('/history', authenticateToken, async (req, res, next) => {
  try {
    const { type, page = 1, limit = 20, startDate, endDate } = req.query;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const take = parseInt(limit);

    const where = {
      userId: req.user.id,
    };

    // Filter by interaction type
    if (type) {
      const validTypes = ['VIEW', 'SAVE', 'UNSAVE', 'COMPARE', 'FILTER', 'SEARCH'];
      if (validTypes.includes(type.toUpperCase())) {
        where.interactionType = type.toUpperCase();
      }
    }

    // Filter by date range
    if (startDate || endDate) {
      where.timestamp = {};
      if (startDate) where.timestamp.gte = new Date(startDate);
      if (endDate) where.timestamp.lte = new Date(endDate);
    }

    const [interactions, total] = await Promise.all([
      prisma.userInteraction.findMany({
        where,
        include: {
          property: true,
        },
        orderBy: { timestamp: 'desc' },
        skip,
        take,
      }),
      prisma.userInteraction.count({ where }),
    ]);

    const totalPages = Math.ceil(total / take);

    ApiResponse.success(res, {
      interactions,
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
 * /api/interactions/stats:
 *   get:
 *     summary: Get interaction statistics and most recent views
 *     tags: [Interactions]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Stats retrieved successfully
 */

// Get interaction statistics for user
router.get('/stats', authenticateToken, async (req, res, next) => {
  try {
    const stats = await prisma.userInteraction.groupBy({
      by: ['interactionType'],
      where: { userId: req.user.id },
      _count: { interactionType: true },
    });

    const formattedStats = stats.reduce((acc, stat) => {
      acc[stat.interactionType.toLowerCase()] = stat._count.interactionType;
      return acc;
    }, {});

    // Get most viewed properties
    const mostViewed = await prisma.userInteraction.findMany({
      where: {
        userId: req.user.id,
        interactionType: 'VIEW',
        propertyId: { not: null },
      },
      include: { property: true },
      take: 5,
      orderBy: { timestamp: 'desc' },
    });

    ApiResponse.success(res, {
      interactionCounts: formattedStats,
      recentlyViewed: mostViewed.map((i) => i.property),
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
