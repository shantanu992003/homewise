const geocodingService = require('./geocodingService');

/**
 * Utility functions for generating map URLs and handling coordinates
 */

/**
 * Generates a Google Maps embed URL from latitude and longitude coordinates
 * @param {number} latitude - The latitude coordinate
 * @param {number} longitude - The longitude coordinate
 * @param {string} address - Optional address for the marker label
 * @returns {string} Google Maps embed URL
 */
function generateGoogleMapsEmbedURL(latitude, longitude, address = '') {
  if (!latitude || !longitude) {
    console.warn('Invalid coordinates provided for map generation');
    return null;
  }

  // Validate coordinate ranges
  if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
    console.warn('Coordinates out of valid range');
    return null;
  }

  const apiKey = process.env.GOOGLE_MAPS_API_KEY;

  if (apiKey) {
    // Use the official Google Maps Embed API with API key for better accuracy
    const embedUrl = `https://www.google.com/maps/embed/v1/place?key=${apiKey}&q=${latitude},${longitude}&zoom=16`;
    return embedUrl;
  } else {
    // Fallback to basic embed without API key
    const embedUrl = `https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3000!2d${longitude}!3d${latitude}!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2z${encodeURIComponent(latitude + ',' + longitude)}!5e0!3m2!1sen!2sau!4v${Date.now()}!5m2!1sen!2sau`;
    return embedUrl;
  }
}

/**
 * Gets accurate coordinates using Google Geocoding API with intelligent fallback strategy
 * Priority order: 1) Google API geocoding, 2) Stored property coordinates, 3) Suburb coordinates
 * @async
 * @param {Object} property - Property object containing address details
 * @param {Object} [suburb=null] - Suburb object for coordinate fallback
 * @returns {Promise<{latitude: number, longitude: number}|null>} Coordinates or null if unavailable
 */
async function getAccurateCoordinates(property, suburb = null) {
  // First try to geocode the address using Google API
  try {
    const geocoded = await geocodingService.geocodeAddress(
      property.address,
      property.suburb,
      property.postcode
    );

    if (geocoded) {
      return {
        latitude: geocoded.latitude,
        longitude: geocoded.longitude,
      };
    }
  } catch (error) {
    console.warn(`Geocoding failed for ${property.address}:`, error.message);
  }

  // Fallback to stored property coordinates
  if (property.latitude && property.longitude) {
    return {
      latitude: property.latitude,
      longitude: property.longitude,
    };
  }

  // Fallback to suburb coordinates if available
  if (suburb && suburb.latitude && suburb.longitude) {
    return {
      latitude: suburb.latitude,
      longitude: suburb.longitude,
    };
  }

  // No coordinates available
  console.warn(`No coordinates available for property ${property.id} at ${property.address}`);
  return null;
}
/**
 * Generates a map embed URL for a property using accurate geocoding
 * @param {Object} property - Property object
 * @param {Object} suburb - Optional suburb object for fallback coordinates
 * @returns {Promise<string|null>} Map embed URL or null if no coordinates available
 */
async function generatePropertyMapURL(property, suburb = null) {
  const coordinates = await getAccurateCoordinates(property, suburb);

  if (!coordinates) {
    console.warn(`No coordinates available for property ${property.id} in ${property.suburb}`);
    return null;
  }

  const address = `${property.address}, ${property.suburb}`;
  return generateGoogleMapsEmbedURL(coordinates.latitude, coordinates.longitude, address);
}

module.exports = {
  generateGoogleMapsEmbedURL,
  getAccurateCoordinates,
  generatePropertyMapURL,
};
