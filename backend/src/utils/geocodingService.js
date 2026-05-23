/**
 * Google Cloud Geocoding Service
 * Converts addresses to accurate latitude/longitude coordinates
 */

const axios = require('axios');

/**
 * Google Cloud Geocoding Service for converting addresses to coordinates
 * @class GeocodingService
 */
class GeocodingService {
  /**
   * Creates an instance of GeocodingService
   * @constructor
   */
  constructor() {
    this.apiKey = process.env.GOOGLE_MAPS_API_KEY;
    this.baseUrl = 'https://maps.googleapis.com/maps/api/geocode/json';

    if (!this.apiKey) {
      console.warn('GOOGLE_MAPS_API_KEY not found in environment variables');
    }
  }

  /**
   * Geocode an address using Google Geocoding API
   * @param {string} address - Full address to geocode
   * @param {string} suburb - Suburb for better accuracy
   * @param {string} postcode - Postcode for better accuracy
   * @returns {Promise<{latitude: number, longitude: number}|null>}
   */
  async geocodeAddress(address, suburb, postcode) {
    if (!this.apiKey) {
      console.warn('Cannot geocode: Google Maps API key not configured');
      return null;
    }

    try {
      // Construct full address for better accuracy
      const fullAddress = `${address}, ${suburb} ${postcode}, NSW, Australia`;

      const response = await axios.get(this.baseUrl, {
        params: {
          address: fullAddress,
          key: this.apiKey,
          region: 'au', // Bias results to Australia
          components: 'country:AU', // Restrict to Australia
        },
        timeout: 5000, // 5 second timeout
      });

      if (response.data.status === 'OK' && response.data.results.length > 0) {
        const location = response.data.results[0].geometry.location;

        return {
          latitude: location.lat,
          longitude: location.lng,
          formattedAddress: response.data.results[0].formatted_address,
          accuracy: response.data.results[0].geometry.location_type,
        };
      } else {
        console.warn(`Geocoding failed for "${fullAddress}": ${response.data.status}`);
        return null;
      }
    } catch (error) {
      console.error(`Geocoding error for "${address}":`, error.message);
      return null;
    }
  }

  /**
   * Geocode multiple addresses with rate limiting
   * @param {Array<{address: string, suburb: string, postcode: string}>} addresses
   * @returns {Promise<Array<{latitude: number, longitude: number}|null>>}
   */
  async geocodeMultiple(addresses) {
    const results = [];

    for (let i = 0; i < addresses.length; i++) {
      const { address, suburb, postcode } = addresses[i];

      try {
        const result = await this.geocodeAddress(address, suburb, postcode);
        results.push(result);

        // Rate limiting: wait 100ms between requests to avoid hitting API limits
        if (i < addresses.length - 1) {
          await new Promise((resolve) => setTimeout(resolve, 100));
        }
      } catch (error) {
        console.error(`Failed to geocode address ${i}:`, error.message);
        results.push(null);
      }
    }

    return results;
  }

  /**
   * Test if the geocoding service is working
   * @returns {Promise<boolean>}
   */
  async testConnection() {
    try {
      const result = await this.geocodeAddress('1 George Street', 'Sydney', '2000');
      return result !== null;
    } catch (error) {
      console.error('Geocoding service test failed:', error.message);
      return false;
    }
  }

  /**
   * Find nearby places using Google Places API with type parameter
   * @param {number} latitude - Property latitude
   * @param {number} longitude - Property longitude
   * @param {string} type - Place type to search for
   * @param {number} radius - Search radius in meters (default: 2000)
   * @returns {Promise<Array>}
   */
  async findNearbyPlaces(latitude, longitude, type, radius = 2000) {
    if (!this.apiKey) {
      console.warn('Cannot search places: Google Maps API key not configured');
      return [];
    }

    try {
      const location = `${latitude},${longitude}`;
      
      const response = await axios.get('https://maps.googleapis.com/maps/api/place/nearbysearch/json', {
        params: {
          location,
          radius,
          type,
          key: this.apiKey,
          region: 'au',
        },
        timeout: 10000,
      });

      if (response.data.status === 'OK' && response.data.results) {
        const places = response.data.results.map(place => ({
          name: place.name,
          distance: this.calculateDistance(
            latitude,
            longitude,
            place.geometry.location.lat,
            place.geometry.location.lng
          ),
          distanceFormatted: `${this.calculateDistance(
            latitude,
            longitude,
            place.geometry.location.lat,
            place.geometry.location.lng
          ).toFixed(1)} km`,
          rating: place.rating || null,
          vicinity: place.vicinity,
          placeId: place.place_id,
          types: place.types
        })).sort((a, b) => a.distance - b.distance);

        return places;
      }
      
      return [];
    } catch (error) {
      console.error(`Error searching for ${type}:`, error.message);
      return [];
    }
  }

  /**
   * Find nearby places using Google Places API with keyword parameter
   * @param {number} latitude - Property latitude
   * @param {number} longitude - Property longitude
   * @param {string} keyword - Keyword to search for
   * @param {number} radius - Search radius in meters (default: 2000)
   * @returns {Promise<Array>}
   */
  async findNearbyPlacesByKeyword(latitude, longitude, keyword, radius = 2000) {
    if (!this.apiKey) {
      console.warn('Cannot search places: Google Maps API key not configured');
      return [];
    }

    try {
      const location = `${latitude},${longitude}`;
      
      const response = await axios.get('https://maps.googleapis.com/maps/api/place/nearbysearch/json', {
        params: {
          location,
          radius,
          keyword,
          key: this.apiKey,
          region: 'au',
        },
        timeout: 10000,
      });
      
      if (response.data.status === 'OK' && response.data.results) {
        const places = response.data.results.map(place => ({
          name: place.name,
          distance: this.calculateDistance(
            latitude,
            longitude,
            place.geometry.location.lat,
            place.geometry.location.lng
          ),
          distanceFormatted: `${this.calculateDistance(
            latitude,
            longitude,
            place.geometry.location.lat,
            place.geometry.location.lng
          ).toFixed(1)} km`,
          rating: place.rating || null,
          vicinity: place.vicinity,
          placeId: place.place_id,
          types: place.types
        })).sort((a, b) => a.distance - b.distance);
        
        return places;
      }
      
      return [];
    } catch (error) {
      console.error(`Error searching for keyword "${keyword}":`, error.message);
      return [];
    }
  }

  /**
   * Calculate distance between two points using Haversine formula
   * @param {number} lat1 - First point latitude
   * @param {number} lng1 - First point longitude
   * @param {number} lat2 - Second point latitude
   * @param {number} lng2 - Second point longitude
   * @returns {number} Distance in kilometers
   */
  calculateDistance(lat1, lng1, lat2, lng2) {
    const R = 6371; // Earth's radius in kilometers
    const dLat = this.toRadians(lat2 - lat1);
    const dLng = this.toRadians(lng2 - lng1);
    
    const a = 
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRadians(lat1)) * Math.cos(this.toRadians(lat2)) *
      Math.sin(dLng / 2) * Math.sin(dLng / 2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  /**
   * Convert degrees to radians
   * @param {number} degrees
   * @returns {number}
   */
  toRadians(degrees) {
    return degrees * (Math.PI / 180);
  }

  /**
   * Find all nearby facilities for a property
   * @param {number} latitude - Property latitude
   * @param {number} longitude - Property longitude
   * @returns {Promise<{facilities: Array, publicTransports: Array}>}
   */
  async findAllNearbyFacilities(latitude, longitude) {
    if (!latitude || !longitude) {
      return { facilities: [], publicTransports: [] };
    }

    try {
      const searches = await Promise.all([
        // Facilities
        this.findNearbyPlaces(latitude, longitude, 'school', 5000),
        this.findNearbyPlacesByKeyword(latitude, longitude, 'hospital', 5000),
        this.findNearbyPlacesByKeyword(latitude, longitude, 'westfield', 5000),
        this.findNearbyPlacesByKeyword(latitude, longitude, 'shopping centre', 5000),
        
        // Public Transport - cast a wide net to get at least 4 results
        this.findNearbyPlacesByKeyword(latitude, longitude, 'bus stop', 2000),
        this.findNearbyPlaces(latitude, longitude, 'train_station', 10000),
        this.findNearbyPlacesByKeyword(latitude, longitude, 'light rail', 5000),
        this.findNearbyPlacesByKeyword(latitude, longitude, 'metro', 10000),
        this.findNearbyPlacesByKeyword(latitude, longitude, 'transport', 5000),
      ]);

      const [schools, hospitals, westfields, shoppingCentres, busStops, trainStations, lightRail, metro, transport] = searches;

      // Filter schools for specific types
      const publicSchools = schools.filter(school => 
        school.name.toLowerCase().includes('public school') || 
        school.name.toLowerCase().includes('primary school')
      );
      const highSchools = schools.filter(school => 
        school.name.toLowerCase().includes('high school')
      );

      // Combine shopping venues
      const allShopping = [...westfields, ...shoppingCentres]
        .sort((a, b) => a.distance - b.distance);

      // Get the closest of each facility type
      const facilities = [
        ...(publicSchools.length > 0 ? [{ name: publicSchools[0].name, distance: publicSchools[0].distanceFormatted }] : []),
        ...(highSchools.length > 0 ? [{ name: highSchools[0].name, distance: highSchools[0].distanceFormatted }] : []),
        ...(allShopping.length > 0 ? [{ name: allShopping[0].name, distance: allShopping[0].distanceFormatted }] : []),
        ...(hospitals.length > 0 ? [{ name: hospitals[0].name, distance: hospitals[0].distanceFormatted }] : []),
      ];

      // Ensure at least 1 train station, then fill with other transport
      const publicTransports = [];

      // Always include closest train station if available
      if (trainStations.length > 0) {
        publicTransports.push({
          name: `Train Station: ${trainStations[0].name}`,
          distance: trainStations[0].distanceFormatted
        });
      }

      // Filter metro stations to only include valid Sydney Metro stations
      const validMetroStations = [
        'Tallawong', 'Rouse Hill', 'Kellyville', 'Bella Vista', 'Norwest', 'Hills Showground', 
        'Castle Hill', 'Cherrybrook', 'Epping', 'Macquarie University', 'Macquarie Park', 
        'North Ryde', 'Chatswood', 'Crows Nest', 'Victoria Cross', 'Barangaroo', 
        'Martin Place', 'Gadigal', 'Central', 'Waterloo', 'Sydenham', 'Bankstown'
      ];

      const filteredMetro = metro.filter(station => {
        // Exclude Woolworths
        if (station.name.toLowerCase().includes('woolworths')) {
          return false;
        }
        // Only include if name contains one of the valid metro station names
        return validMetroStations.some(validStation => 
          station.name.toLowerCase().includes(validStation.toLowerCase())
        );
      });

      // Get other transport options (excluding the train station we already added)
      const otherTransport = [
        ...busStops.map(t => ({ ...t, type: 'Bus Stop' })),
        ...trainStations.slice(1).map(t => ({ ...t, type: 'Train Station' })), // Skip first train station
        ...lightRail.map(t => ({ ...t, type: 'Light Rail' })),
        ...filteredMetro.map(t => ({ ...t, type: 'Metro' })),
        ...transport.map(t => ({ ...t, type: 'Transport' })),
      ]
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 3); // Take closest 3 to make total of 4 with the train station

      // Add the other transport options
      publicTransports.push(...otherTransport.map(t => ({
        name: `${t.type}: ${t.name}`,
        distance: t.distanceFormatted
      })));

      return { facilities, publicTransports };
    } catch (error) {
      console.error('Error finding nearby facilities:', error);
      return { facilities: [], publicTransports: [] };
    }
  }
}

module.exports = new GeocodingService();
