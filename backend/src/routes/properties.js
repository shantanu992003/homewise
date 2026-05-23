const express = require('express');
const router = express.Router();
const { prisma } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');
const ApiResponse = require('../utils/apiResponse');
const { generatePropertyMapURL } = require('../utils/mapUtils');
const geocodingService = require('../utils/geocodingService');

/**
 * @swagger
 * tags:
 *   name: Properties
 *   description: Endpoints for managing property listings
 */

/**
 * @swagger
 * /api/properties:
 *   get:
 *     summary: Get a list of properties with optional filters
 *     tags: [Properties]
 *     parameters:
 *       - in: query
 *         name: suburb
 *         schema:
 *           type: string
 *       - in: query
 *         name: minPrice
 *         schema:
 *           type: number
 *       - in: query
 *         name: maxPrice
 *         schema:
 *           type: number
 *       - in: query
 *         name: propertyType
 *         schema:
 *           type: string
 *       - in: query
 *         name: minBedrooms
 *         schema:
 *           type: number
 *       - in: query
 *         name: maxBedrooms
 *         schema:
 *           type: number
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *         default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *         default: 10
 *     responses:
 *       200:
 *         description: A list of properties
 */

// Get all properties that meet basic filters
router.get('/', async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 10,
      suburb,
      minPrice,
      maxPrice,
      propertyType,
      minBedrooms,
      maxBedrooms,
    } = req.query;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const take = parseInt(limit);

    // Simple filtering based on a few metrics
    const where = {};
    if (suburb) where.suburb = { contains: suburb, mode: 'insensitive' };
    if (minPrice) where.price = { ...where.price, gte: parseInt(minPrice) };
    if (maxPrice) where.price = { ...where.price, lte: parseInt(maxPrice) };
    if (propertyType) where.propertyType = { contains: propertyType, mode: 'insensitive' };
    if (minBedrooms) where.bedrooms = { ...where.bedrooms, gte: parseInt(minBedrooms) };
    if (maxBedrooms) where.bedrooms = { ...where.bedrooms, lte: parseInt(maxBedrooms) };

    const [properties, total] = await Promise.all([
      prisma.property.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.property.count({ where }),
    ]);

    // Get all unique suburb names for coordinate lookup
    const suburbNames = [...new Set(properties.map((p) => p.suburb))];
    const suburbs = await prisma.suburb.findMany({
      where: { name: { in: suburbNames } },
    });

    // Create a map for quick suburb lookup
    const suburbMap = suburbs.reduce((map, suburb) => {
      map[suburb.name] = suburb;
      return map;
    }, {});

    // Add dynamic map URLs to all properties
    const propertiesWithMaps = await Promise.all(
      properties.map(async (property) => {
        const suburb = suburbMap[property.suburb];
        const mapEmbedUrl = await generatePropertyMapURL(property, suburb);

        return {
          ...property,
          mapEmbedUrl:
            mapEmbedUrl ||
            'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d6621.848666172192!2d151.2286925756395!3d-33.91734697320808!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x6b12b18b0302c1a7%3A0x1d017d69037a07a0!2sUNSW%20Sydney!5e0!3m2!1sen!2sau!4v1751015739556!5m2!1sen!2sau',
        };
      })
    );

    const totalPages = Math.ceil(total / take);

    ApiResponse.success(res, {
      properties: propertiesWithMaps,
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
 * /api/properties/{id}:
 *   get:
 *     summary: Get details of a single property by ID
 *     tags: [Properties]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Property ID
 *     responses:
 *       200:
 *         description: Property details
 *       404:
 *         description: Property not found
 */

// Get single property by ID
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const property = await prisma.property.findUnique({
      where: { id },
    });

    if (!property) {
      return ApiResponse.error(res, 'Property not found', 404);
    }

    // Get suburb data for coordinate fallback
    let suburb = null;
    try {
      suburb = await prisma.suburb.findUnique({
        where: { name: property.suburb },
      });
    } catch (suburbError) {
      console.warn(`Could not find suburb data for ${property.suburb}:`, suburbError.message);
    }

    // Generate dynamic map URL using geocoding (now async)
    const mapEmbedUrl = await generatePropertyMapURL(property, suburb);

    // Add the dynamic map URL to the property response
    const propertyWithMap = {
      ...property,
      mapEmbedUrl:
        mapEmbedUrl ||
        'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d6621.848666172192!2d151.2286925756395!3d-33.91734697320808!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x6b12b18b0302c1a7%3A0x1d017d69037a07a0!2sUNSW%20Sydney!5e0!3m2!1sen!2sau!4v1751015739556!5m2!1sen!2sau', // Fallback to original
    };

    ApiResponse.success(res, { property: propertyWithMap });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/properties:
 *   post:
 *     summary: Create a new property listing
 *     tags: [Properties]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - address
 *               - suburb
 *               - postcode
 *               - price
 *               - propertyType
 *               - bedrooms
 *               - bathrooms
 *             properties:
 *               address:
 *                 type: string
 *               suburb:
 *                 type: string
 *               postcode:
 *                 type: string
 *               price:
 *                 type: number
 *               propertyType:
 *                 type: string
 *               bedrooms:
 *                 type: number
 *               bathrooms:
 *                 type: number
 *               description:
 *                 type: string
 *               features:
 *                 type: array
 *                 items:
 *                   type: string
 *               images:
 *                 type: array
 *                 items:
 *                   type: string
 *     responses:
 *       201:
 *         description: Property created successfully
 *       400:
 *         description: Validation error
 */

// Create new property (protected route)
router.post('/', authenticateToken, async (req, res, next) => {
  try {
    const {
      address,
      suburb,
      postcode,
      price,
      propertyType,
      bedrooms,
      bathrooms,
      description,
      features = [],
      images = [],
    } = req.body;

    // Basic validation
    if (
      !address ||
      !suburb ||
      !postcode ||
      !price ||
      !propertyType ||
      bedrooms === undefined ||
      bathrooms === undefined
    ) {
      return ApiResponse.error(
        res,
        'Missing required fields: address, suburb, postcode, price, propertyType, bedrooms, bathrooms',
        400
      );
    }

    if (typeof price !== 'number' || price <= 0) {
      return ApiResponse.error(res, 'Price must be a positive number', 400);
    }

    if (typeof bedrooms !== 'number' || bedrooms < 0) {
      return ApiResponse.error(res, 'Bedrooms must be a non-negative number', 400);
    }

    if (typeof bathrooms !== 'number' || bathrooms < 0) {
      return ApiResponse.error(res, 'Bathrooms must be a non-negative number', 400);
    }

    if (!Array.isArray(features)) {
      return ApiResponse.error(res, 'Features must be an array', 400);
    }

    if (!Array.isArray(images)) {
      return ApiResponse.error(res, 'Images must be an array', 400);
    }

    const property = await prisma.property.create({
      data: {
        address: address.trim(),
        suburb: suburb.trim(), // suburb is now a string field
        postcode: postcode.trim(),
        price,
        propertyType: propertyType.trim(),
        bedrooms,
        bathrooms,
        description: description?.trim() || null,
        features,
        images,
      },
    });

    ApiResponse.success(res, { property }, 'Property created successfully', 201);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/properties/{id}:
 *   put:
 *     summary: Update an existing property
 *     tags: [Properties]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               address:
 *                 type: string
 *               suburb:
 *                 type: string
 *               postcode:
 *                 type: string
 *               price:
 *                 type: number
 *               propertyType:
 *                 type: string
 *               bedrooms:
 *                 type: number
 *               bathrooms:
 *                 type: number
 *               description:
 *                 type: string
 *               features:
 *                 type: array
 *                 items:
 *                   type: string
 *               images:
 *                 type: array
 *                 items:
 *                   type: string
 *     responses:
 *       200:
 *         description: Property updated successfully
 *       400:
 *         description: Validation error
 *       404:
 *         description: Property not found
 */

// Update property (protected route)
router.put('/:id', authenticateToken, async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      address,
      suburb,
      postcode,
      price,
      propertyType,
      bedrooms,
      bathrooms,
      description,
      features,
      images,
    } = req.body;

    // Check if property exists
    const existingProperty = await prisma.property.findUnique({
      where: { id },
    });

    if (!existingProperty) {
      return ApiResponse.error(res, 'Property not found', 404);
    }

    // Validate updated fields
    if (price !== undefined && (typeof price !== 'number' || price <= 0)) {
      return ApiResponse.error(res, 'Price must be a positive number', 400);
    }

    if (bedrooms !== undefined && (typeof bedrooms !== 'number' || bedrooms < 0)) {
      return ApiResponse.error(res, 'Bedrooms must be a non-negative number', 400);
    }

    if (bathrooms !== undefined && (typeof bathrooms !== 'number' || bathrooms < 0)) {
      return ApiResponse.error(res, 'Bathrooms must be a non-negative number', 400);
    }

    if (features !== undefined && !Array.isArray(features)) {
      return ApiResponse.error(res, 'Features must be an array', 400);
    }

    if (images !== undefined && !Array.isArray(images)) {
      return ApiResponse.error(res, 'Images must be an array', 400);
    }

    const updatedProperty = await prisma.property.update({
      where: { id },
      data: {
        ...(address && { address: address.trim() }),
        ...(suburb && { suburb: suburb.trim() }), // suburb is now a string field
        ...(postcode && { postcode: postcode.trim() }),
        ...(price !== undefined && { price }),
        ...(propertyType && { propertyType: propertyType.trim() }),
        ...(bedrooms !== undefined && { bedrooms }),
        ...(bathrooms !== undefined && { bathrooms }),
        ...(description !== undefined && { description: description?.trim() || null }),
        ...(features && { features }),
        ...(images && { images }),
      },
    });

    ApiResponse.success(res, { property: updatedProperty }, 'Property updated successfully');
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/properties/{id}:
 *   delete:
 *     summary: Delete a property by ID
 *     tags: [Properties]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Property deleted successfully
 *       404:
 *         description: Property not found
 */

// Delete property (protected route)
router.delete('/:id', authenticateToken, async (req, res, next) => {
  try {
    const { id } = req.params;

    // Check if property exists
    const existingProperty = await prisma.property.findUnique({
      where: { id },
    });

    if (!existingProperty) {
      return ApiResponse.error(res, 'Property not found', 404);
    }

    await prisma.property.delete({
      where: { id },
    });

    ApiResponse.success(res, null, 'Property deleted successfully');
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/properties/{id}/nearby-facilities:
 *   get:
 *     summary: Get nearby facilities for a property
 *     tags: [Properties]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Nearby facilities retrieved successfully
 */
router.get('/:id/nearby-facilities', async (req, res, next) => {
  try {
    const { id } = req.params;
    
    const property = await prisma.property.findUnique({
      where: { id },
    });

    if (!property) {
      return ApiResponse.error(res, 'Property not found', 404);
    }

    // Get coordinates from property or geocode the address
    let latitude = property.latitude;
    let longitude = property.longitude;

    if (!latitude || !longitude) {
      const geocoded = await geocodingService.geocodeAddress(
        property.address,
        property.suburb,
        property.postcode
      );
      
      if (geocoded) {
        latitude = geocoded.latitude;
        longitude = geocoded.longitude;
        
        // Update the property with coordinates
        await prisma.property.update({
          where: { id },
          data: { latitude, longitude }
        });
      } else {
        return ApiResponse.error(res, 'Could not determine property location', 400);
      }
    }

    const { facilities, publicTransports } = await geocodingService.findAllNearbyFacilities(
      latitude, 
      longitude
    );

    ApiResponse.success(res, { 
      facilities, 
      publicTransports,
      debug: {
        propertyCoordinates: { latitude, longitude },
        searchPerformed: true
      }
    });
  } catch (error) {
    console.error('Error in nearby-facilities route:', error);
    next(error);
  }
});

module.exports = router;
