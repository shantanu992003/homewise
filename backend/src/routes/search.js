const express = require('express');
const router = express.Router();
const { prisma } = require('../config/database');
const ApiResponse = require('../utils/apiResponse');
const { generatePropertyMapURL } = require('../utils/mapUtils');

/**
 * @swagger
 * tags:
 *   name: Search
 *   description: Advanced property search and suggestion endpoints
 */

/**
 * @swagger
 * /api/search/properties:
 *   get:
 *     summary: Perform an advanced search for properties
 *     tags: [Search]
 *     parameters:
 *       - in: query
 *         name: query
 *         schema:
 *           type: string
 *         description: General text search across address, suburb, and description
 *       - in: query
 *         name: suburb
 *         schema:
 *           type: string
 *       - in: query
 *         name: postcode
 *         schema:
 *           type: string
 *       - in: query
 *         name: minPrice
 *         schema:
 *           type: integer
 *       - in: query
 *         name: maxPrice
 *         schema:
 *           type: integer
 *       - in: query
 *         name: propertyType
 *         schema:
 *           type: string
 *       - in: query
 *         name: minBedrooms
 *         schema:
 *           type: integer
 *       - in: query
 *         name: maxBedrooms
 *         schema:
 *           type: integer
 *       - in: query
 *         name: minBathrooms
 *         schema:
 *           type: integer
 *       - in: query
 *         name: maxBathrooms
 *         schema:
 *           type: integer
 *       - in: query
 *         name: features
 *         schema:
 *           type: string
 *         description: Comma-separated list of features
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [price, bedrooms, bathrooms, createdAt, suburb]
 *         default: createdAt
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *         default: desc
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *         default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *         default: 20
 *     responses:
 *       200:
 *         description: List of filtered properties with map URLs and pagination
 *       400:
 *         description: Invalid input parameters
 */

// Advanced property search
router.get('/properties', async (req, res, next) => {
  try {
    const {
      query,
      suburb,
      postcode,
      minPrice,
      maxPrice,
      propertyType,
      minBedrooms,
      maxBedrooms,
      minBathrooms,
      maxBathrooms,
      minCarSpaces,
      maxCarSpaces,
      minLandSize,
      maxLandSize,
      features,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      page = 1,
      limit = 20,
    } = req.query;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const take = parseInt(limit);

    const where = {};

    // Text query matches across address, suburb, and description
    if (query) {
      where.OR = [
        { address: { contains: query, mode: 'insensitive' } },
        { suburb: { contains: query, mode: 'insensitive' } },
        { description: { contains: query, mode: 'insensitive' } },
      ];
    }

    // Location filters
    if (suburb) {
      where.suburb = { contains: suburb, mode: 'insensitive' };
    }
    if (postcode) {
      where.postcode = { contains: postcode, mode: 'insensitive' };
    }

    // Price range
    if (minPrice || maxPrice) {
      where.price = {};
      if (minPrice) where.price.gte = parseInt(minPrice);
      if (maxPrice) where.price.lte = parseInt(maxPrice);
    }

    // Property type
    if (propertyType) {
      where.propertyType = { contains: propertyType, mode: 'insensitive' };
    }

    // Bedroom range
    if (minBedrooms || maxBedrooms) {
      where.bedrooms = {};
      if (minBedrooms) where.bedrooms.gte = parseInt(minBedrooms);
      if (maxBedrooms) where.bedrooms.lte = parseInt(maxBedrooms);
    }

    // Bathroom range
    if (minBathrooms || maxBathrooms) {
      where.bathrooms = {};
      if (minBathrooms) where.bathrooms.gte = parseInt(minBathrooms);
      if (maxBathrooms) where.bathrooms.lte = parseInt(maxBathrooms);
    }

    // Car spaces range
    if (minCarSpaces || maxCarSpaces) {
      where.carSpaces = {};
      if (minCarSpaces) where.carSpaces.gte = parseInt(minCarSpaces);
      if (maxCarSpaces) where.carSpaces.lte = parseInt(maxCarSpaces);
    }

    // Land size range
    if (minLandSize || maxLandSize) {
      where.landSize = {};
      if (minLandSize) where.landSize.gte = parseFloat(minLandSize);
      if (maxLandSize) where.landSize.lte = parseFloat(maxLandSize);
    }

    // Features filter
    if (features) {
      const featureList = features.split(',').map((f) => f.trim().toLowerCase());
      where.features = {
        hasEvery: featureList,
      };
    }

    // Sorting options
    const validSortFields = ['price', 'bedrooms', 'bathrooms', 'createdAt', 'suburb'];
    const sortField = validSortFields.includes(sortBy) ? sortBy : 'createdAt';
    const order = sortOrder.toLowerCase() === 'asc' ? 'asc' : 'desc';

    const [properties, total] = await Promise.all([
      prisma.property.findMany({
        where,
        skip,
        take,
        orderBy: { [sortField]: order },
      }),
      prisma.property.count({ where }),
    ]);

    // Get suburb data for coordinate fallback
    const suburbNames = [...new Set(properties.map((p) => p.suburb))];
    const suburbs = await prisma.suburb.findMany({
      where: { name: { in: suburbNames } },
    });

    const suburbMap = suburbs.reduce((map, suburb) => {
      map[suburb.name] = suburb;
      return map;
    }, {});

    // Add dynamic map URLs to search results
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
      filters: {
        query,
        suburb,
        postcode,
        priceRange: { min: minPrice, max: maxPrice },
        propertyType,
        bedroomRange: { min: minBedrooms, max: maxBedrooms },
        bathroomRange: { min: minBathrooms, max: maxBathrooms },
        features: features?.split(',').map((f) => f.trim()) || [],
        sortBy: sortField,
        sortOrder: order,
      },
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/search/suggestions:
 *   get:
 *     summary: Get auto-complete suggestions for suburbs or addresses
 *     tags: [Search]
 *     parameters:
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [suburb, address]
 *         required: true
 *         description: Type of suggestion to retrieve
 *       - in: query
 *         name: query
 *         schema:
 *           type: string
 *         required: true
 *         description: Text input for suggestion matching
 *     responses:
 *       200:
 *         description: Suggestions retrieved successfully
 *       400:
 *         description: Missing or invalid query parameters
 */

// Autofill functionality for suburbs and addresses (easy to expand)
router.get('/suggestions', async (req, res, next) => {
  try {
    const { type, query } = req.query;

    if (!type || !query) {
      return ApiResponse.error(res, 'Type and query parameters required', 400);
    }

    let suggestions = [];

    switch (type) {
      case 'suburb':
        const suburbs = await prisma.property.findMany({
          where: {
            suburb: { contains: query, mode: 'insensitive' },
          },
          select: { suburb: true },
          distinct: ['suburb'],
          take: 10,
        });
        suggestions = suburbs.map((s) => s.suburb);
        break;

      case 'address':
        const addresses = await prisma.property.findMany({
          where: {
            address: { contains: query, mode: 'insensitive' },
          },
          select: { address: true },
          distinct: ['address'],
          take: 10,
        });
        suggestions = addresses.map((a) => a.address);
        break;

      default:
        return ApiResponse.error(res, 'Invalid suggestion type', 400);
    }

    ApiResponse.success(res, { suggestions });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
