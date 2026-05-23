const express = require('express');
const router = express.Router();
const { prisma } = require('../config/database');
const ApiResponse = require('../utils/apiResponse');
const geocodingService = require('../utils/geocodingService');

/**
 * @swagger
 * /api/debug/db-test:
 *   get:
 *     summary: Check if the database connection is successful
 *     tags: [Debug]
 *     responses:
 *       200:
 *         description: Database connection successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *       500:
 *         description: Database connection failed
 */

// Test database connection
router.get('/db-test', async (req, res, next) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    ApiResponse.success(res, null, 'Database connection successful');
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/debug/models-test:
 *   get:
 *     summary: Test access to Prisma models and return counts
 *     tags: [Debug]
 *     responses:
 *       200:
 *         description: Successfully fetched model counts
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   type: object
 *                   properties:
 *                     users:
 *                       type: integer
 *                     properties:
 *                       type: integer
 *       500:
 *         description: Error accessing models
 */

// Test Prisma models
router.get('/models-test', async (req, res, next) => {
  try {
    const userCount = await prisma.user.count();
    const propertyCount = await prisma.property.count();

    ApiResponse.success(
      res,
      {
        users: userCount,
        properties: propertyCount,
      },
      'Database models accessible'
    );
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/debug/google-maps-config:
 *   get:
 *     summary: Get Google Maps API configuration for frontend
 *     tags: [Debug]
 *     responses:
 *       200:
 *         description: Google Maps API key returned successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     apiKey:
 *                       type: string
 *       500:
 *         description: Google Maps API key not configured
 */

// Get Google Maps API configuration
router.get('/google-maps-config', async (req, res, next) => {
  try {
    const apiKey = process.env.GOOGLE_MAPS_API_KEY;
    
    if (!apiKey) {
      return ApiResponse.error(res, 'Google Maps API key not configured', 500);
    }

    ApiResponse.success(res, { apiKey }, 'Google Maps configuration retrieved');
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/debug/geocode:
 *   post:
 *     summary: Geocode an address to get coordinates
 *     tags: [Debug]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               address:
 *                 type: string
 *                 example: "123 George Street"
 *               suburb:
 *                 type: string
 *                 example: "Sydney"
 *               postcode:
 *                 type: string
 *                 example: "2000"
 *     responses:
 *       200:
 *         description: Address geocoded successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     latitude:
 *                       type: number
 *                     longitude:
 *                       type: number
 *                     formattedAddress:
 *                       type: string
 *       400:
 *         description: Missing required fields or geocoding failed
 *       500:
 *         description: Internal server error
 */

// Geocode an address
router.post('/geocode', async (req, res, next) => {
  try {
    const { address, suburb, postcode } = req.body;

    // Enhanced validation
    if (!address || !suburb || typeof address !== 'string' || typeof suburb !== 'string') {
      return ApiResponse.error(res, 'Address and suburb are required and must be strings', 400);
    }

    // Trim whitespace
    const trimmedAddress = address.trim();
    const trimmedSuburb = suburb.trim();

    if (trimmedAddress === '' || trimmedSuburb === '') {
      return ApiResponse.error(res, 'Address and suburb cannot be empty', 400);
    }

    
    const result = await geocodingService.geocodeAddress(trimmedAddress, trimmedSuburb, postcode);

    if (!result) {
      return ApiResponse.error(res, 'Could not geocode the provided address', 400);
    }

    ApiResponse.success(res, result, 'Address geocoded successfully');
  } catch (error) {
    console.error('Geocoding endpoint error:', error);
    next(error);
  }
});

module.exports = router;
