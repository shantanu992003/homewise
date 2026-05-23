const express = require('express');
const router = express.Router();
const { prisma } = require('../config/database');
const ApiResponse = require('../utils/apiResponse');
const geocodingService = require('../utils/geocodingService');

/**
 * @swagger
 * tags:
 *   name: Suburbs
 *   description: Suburb data and price history
 */

/**
 * @swagger
 * /api/suburbs/name/{name}:
 *   get:
 *     summary: Get suburb details by name
 *     tags: [Suburbs]
 *     parameters:
 *       - in: path
 *         name: name
 *         required: true
 *         schema:
 *           type: string
 *         description: Name of the suburb
 *     responses:
 *       200:
 *         description: Suburb details returned successfully
 *       404:
 *         description: Suburb not found
 */

router.get('/name/:name', async (req, res, next) => {
  try {
    const { name } = req.params;

    const suburb = await prisma.suburb.findUnique({
      where: { name },
    });

    if (!suburb) {
      return ApiResponse.error(res, 'Suburb not found', 404);
    }

    ApiResponse.success(res, { suburb });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/suburbs/price-history/{name}:
 *   get:
 *     summary: Get 5-year price history for a suburb
 *     tags: [Suburbs]
 *     parameters:
 *       - in: path
 *         name: name
 *         required: true
 *         schema:
 *           type: string
 *         description: Name of the suburb
 *       - in: query
 *         name: propertyType
 *         schema:
 *           type: string
 *           enum: [house, unit]
 *         default: house
 *         description: Property type to fetch price history for
 *     responses:
 *       200:
 *         description: Price history returned successfully
 *       404:
 *         description: Suburb not found
 */

router.get('/price-history/:name', async (req, res, next) => {
  try {
    const { name } = req.params;
    const { propertyType = 'house' } = req.query;

    const suburb = await prisma.suburb.findUnique({
      where: { name },
    });

    if (!suburb) {
      return ApiResponse.error(res, 'Suburb not found', 404);
    }

    const priceHistory = generatePriceHistory(suburb, propertyType);

    ApiResponse.success(res, {
      suburb: name,
      propertyType,
      priceHistory,
    });
  } catch (error) {
    next(error);
  }
});

function generatePriceHistory(suburb, propertyType) {
  const currentPrice = propertyType === 'house' ? suburb.medianHousePrice : suburb.medianUnitPrice;

  if (!currentPrice) {
    return [];
  }

  const history = [];
  const now = new Date();
  const months = 59; // Set to ((Num Years * 12) - 1) for 5 years

  for (let i = months; i >= 0; i--) {
    const date = new Date(now);
    date.setMonth(date.getMonth() - i);

    const monthsFromStart = months - i;
    const totalMonths = months;
    const progressRatio = monthsFromStart / totalMonths;

    // Start price is lower, end price is current price
    const startPriceRatio = 0.75; // Predict 33% growth
    const basePrice = currentPrice * (startPriceRatio + (1 - startPriceRatio) * progressRatio);
    const volatility = 0.02; // 2% volatility
    const seasonality = Math.sin((monthsFromStart / 12) * 2 * Math.PI) * 0.01;
    const randomFactor = 1 + (Math.random() - 0.5) * volatility;
    const seasonalFactor = 1 + seasonality;

    const price = Math.round(basePrice * randomFactor * seasonalFactor);

    history.push({
      date: date.toISOString().split('T')[0], // YYYY-MM-DD
      price: price,
      formattedDate: date
        .toLocaleDateString('en-AU', {
          year: '2-digit',
          month: 'short',
        })
        .replace(' ', " '"),
    });
  }

  return history;
}

/**
 * @swagger
 * /api/suburbs/{name}/nearby-facilities:
 *   get:
 *     summary: Get nearby schools and facilities for a suburb
 *     tags: [Suburbs]
 *     parameters:
 *       - in: path
 *         name: name
 *         required: true
 *         schema:
 *           type: string
 *         description: Name of the suburb
 *     responses:
 *       200:
 *         description: Nearby facilities returned successfully
 *       404:
 *         description: Suburb not found
 */

router.get('/:name/nearby-facilities', async (req, res, next) => {
  try {
    const { name } = req.params;

    const suburb = await prisma.suburb.findUnique({
      where: { name },
    });

    if (!suburb) {
      return ApiResponse.error(res, 'Suburb not found', 404);
    }

    if (!suburb.latitude || !suburb.longitude) {
      return ApiResponse.error(res, 'Suburb coordinates not available', 400);
    }

    // Get nearby facilities using geocoding service
    const nearbyData = await geocodingService.findAllNearbyFacilities(
      suburb.latitude,
      suburb.longitude
    );

    // Filter to get 3 schools and key facilities
    const schools = nearbyData.facilities.filter(f => 
      f.name.toLowerCase().includes('school')
    ).slice(0, 3);

    // Get one train station and one shopping center
    const trainStation = nearbyData.publicTransports.find(t => 
      t.name.toLowerCase().includes('train')
    );
    
    const shoppingCenter = nearbyData.facilities.find(f => 
      f.name.toLowerCase().includes('shopping') || 
      f.name.toLowerCase().includes('westfield') ||
      f.name.toLowerCase().includes('center') ||
      f.name.toLowerCase().includes('centre')
    );

    const facilitiesAndSchools = [
      ...schools,
      ...(trainStation ? [trainStation] : []),
      ...(shoppingCenter ? [shoppingCenter] : [])
    ];

    ApiResponse.success(res, {
      suburb: name,
      schools,
      facilitiesAndSchools,
      coordinates: {
        latitude: suburb.latitude,
        longitude: suburb.longitude
      }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
