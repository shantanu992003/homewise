const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const RecommendationService = require('../services/Recommendation/RecommendationService');
const jwt = require('jsonwebtoken');

/**
 * @swagger
 * tags:
 *   name: Recommendations
 *   description: Personalized and generic property recommendations
 */

/**
 * @swagger
 * /api/recommendations:
 *   get:
 *     summary: Get recommended properties for the authenticated user
 *     tags: [Recommendations]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Successfully retrieved recommendations
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     description: Property object
 *       401:
 *         description: Unauthorized – token missing or invalid
 *       500:
 *         description: Internal server error
 */

// GET /properties/recommended
router.get('/', authenticateToken, async (req, res) => {
  let userId = null;

  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      userId = decoded.userId;
    }

    const recommended = await RecommendationService.getRecommendations(userId);
    res.json({ success: true, data: recommended });
  } catch (err) {
    console.error('Recommendation error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
