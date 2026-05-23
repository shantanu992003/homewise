/**
 * Standardized API response utility class
 * @class ApiResponse
 */
class ApiResponse {
  /**
   * Sends a successful API response
   * @static
   * @param {Object} res - Express response object
   * @param {*} data - Response data payload
   * @param {string} [message='Success'] - Success message
   * @param {number} [statusCode=200] - HTTP status code
   * @returns {Object} JSON response
   */
  static success(res, data, message = 'Success', statusCode = 200) {
    return res.status(statusCode).json({
      success: true,
      message,
      data,
    });
  }

  /**
   * Sends an error API response
   * @static
   * @param {Object} res - Express response object
   * @param {string} [message='Error'] - Error message
   * @param {number} [statusCode=500] - HTTP status code
   * @param {*} [errors=null] - Additional error details
   * @returns {Object} JSON response
   */
  static error(res, message = 'Error', statusCode = 500, errors = null) {
    return res.status(statusCode).json({
      success: false,
      message,
      ...(errors && { errors }),
    });
  }
}

module.exports = ApiResponse;
