const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { prisma } = require('../config/database');
const ApiResponse = require('../utils/apiResponse');
const { authenticateToken } = require('../middleware/auth');

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Register a new user
 *     tags:
 *       - Auth
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *               name:
 *                 type: string
 *               preferences:
 *                 type: object
 *             example:
 *               email: test@example.com
 *               password: test1234
 *               name: Test User
 *               preferences:
 *                 minPrice: 500000
 *                 maxPrice: 900000
 *     responses:
 *       201:
 *         description: User successfully registered
 *       400:
 *         description: Missing email or password
 *       409:
 *         description: Email already exists
 */

router.post('/register', async (req, res, next) => {
  try {
    const { email, password, name, preferences } = req.body;

    // Basic empty check
    if (!email || !password) {
      return ApiResponse.error(res, 'Email and Password required!', 400);
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return ApiResponse.error(
        res,
        'This Email is already associated with a User! Try logging in instead.',
        409
      );
    }

    // Create user with hashed pw
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { email, password: hashedPassword, name },
    });

    if (preferences) {
      await prisma.userPreferences.create({
        data: {
          userId: user.id,
          minPrice: preferences.minPrice || null,
          maxPrice: preferences.maxPrice || null,
          preferredSuburbs: preferences.preferredSuburbs || [],
          propertyTypes: preferences.propertyTypes || [],
          minBedrooms: preferences.minBedrooms || null,
          maxBedrooms: preferences.maxBedrooms || null,
          rentalYieldEnabled: preferences.rentalYieldEnabled || true,
          rentalYieldMin: preferences.rentalYieldMin || null,
          capitalGrowthPotentialEnabled: preferences.capitalGrowthPotentialEnabled || true,
          capitalGrowthPotentialMin: preferences.capitalGrowthPotentialMin || null,
          schoolProximityEnabled: preferences.schoolProximityEnabled || true,
          schoolProximityMax: preferences.schoolProximityMax || null,
          transportProximityEnabled: preferences.transportProximityEnabled || true,
          transportProximityMax: preferences.transportProximityMax || null,
        },
      });
    }

    // Generate JWT
    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' });

    // Return successfully but omit password from response
    const { password: _, ...userResponse } = user;
    ApiResponse.success(res, { user: userResponse, token }, 'Registration successful', 201);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Login an existing user
 *     tags:
 *       - Auth
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *           example:
 *             email: test@example.com
 *             password: test1234
 *     responses:
 *       200:
 *         description: Successful login
 *       400:
 *         description: Missing email or password
 *       401:
 *         description: Invalid credentials
 */

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Basic empty check
    if (!email || !password) {
      return ApiResponse.error(res, 'Email and Password required!', 400);
    }

    // Check if a user exists with that email and if the password matches that user
    // Returns an error if either are wrong but obfuscates which one for security
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return ApiResponse.error(res, 'Invalid Username or Password!', 401);
    }

    // Generate JWT
    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' });

    // Return successfully but omit password from response
    const { password: _, ...userResponse } = user;
    ApiResponse.success(res, { user: userResponse, token });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /api/auth/me:
 *   get:
 *     summary: Get current authenticated user's details
 *     tags:
 *       - Auth
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Returns the user info
 *       401:
 *         description: Unauthorized
 */

router.get('/me', authenticateToken, async (req, res, next) => {
  try {
    const { password: _, ...userResponse } = req.user;
    ApiResponse.success(res, { user: userResponse });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
