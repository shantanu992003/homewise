const jwt = require('jsonwebtoken');
const { prisma } = require('../config/database');
const ApiResponse = require('../utils/apiResponse');

/**
 * JWT authentication middleware
 * Validates Bearer token and attaches user to request object
 * @async
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object  
 * @param {Function} next - Express next middleware function
 * @returns {void}
 */
const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    const token = authHeader?.split(' ')[1];

    if (!token) {
      return ApiResponse.error(res, 'Access token required!', 401);
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await prisma.user.findUnique({ where: { id: decoded.userId } });

    if (!user) {
      return ApiResponse.error(res, 'Invalid Token!', 401);
    }

    req.user = user;
    next();
  } catch (error) {
    return ApiResponse.error(res, 'Invalid Token!', 401);
  }
};
module.exports = { authenticateToken };
