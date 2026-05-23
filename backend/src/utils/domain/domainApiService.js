const axios = require('axios');

class DomainApiService {
  constructor() {
    this.baseURL = 'https://api.domain.com.au/v1';
    this.apiKey = process.env.DOMAIN_API_KEY;
    this.clientId = process.env.DOMAIN_CLIENT_ID;
    this.clientSecret = process.env.DOMAIN_CLIENT_SECRET;
    this.accessToken = null;
    this.tokenExpiry = null;
  }

  // OAuth2 authentication
  async authenticate() {
    if (this.accessToken && this.tokenExpiry > Date.now()) {
      return this.accessToken;
    }

    try {
      const response = await axios.post('https://auth.domain.com.au/v1/connect/token', {
        grant_type: 'client_credentials',
        scope: 'api_listings_read api_properties_read api_locations_read api_agencies_read'
      }, {
        auth: {
          username: this.clientId,
          password: this.clientSecret
        },
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      });

      this.accessToken = response.data.access_token;
      this.tokenExpiry = Date.now() + (response.data.expires_in * 1000) - 60000; // Refresh 1 min early
      return this.accessToken;
    } catch (error) {
      console.error('Domain API authentication failed:', error);
      throw new Error('Failed to authenticate with Domain API');
    }
  }

  // Generic request method
  async request(endpoint, options = {}) {
    const token = await this.authenticate();
    
    try {
      const response = await axios({
        url: `${this.baseURL}${endpoint}`,
        headers: {
          'Authorization': `Bearer ${token}`,
          'X-Api-Key': this.apiKey,
          'Content-Type': 'application/json',
          ...options.headers
        },
        ...options
      });
      
      return response.data;
    } catch (error) {
      console.error(`Domain API request failed for ${endpoint}:`, error.response?.data || error.message);
      throw error;
    }
  }

  // Search for residential listings
  async searchListings(params = {}) {
    const searchParams = {
      listingType: 'Sale',
      propertyTypes: ['House', 'Apartment', 'Townhouse', 'Villa', 'Studio'],
      pageSize: 100,
      locations: params.suburbs || [],
      minPrice: params.minPrice,
      maxPrice: params.maxPrice,
      minBedrooms: params.minBedrooms,
      maxBedrooms: params.maxBedrooms,
      ...params
    };

    return this.request('/listings/residential/_search', {
      method: 'POST',
      data: searchParams
    });
  }

  // Get detailed property information
  async getPropertyDetails(propertyId) {
    return this.request(`/properties/${propertyId}`);
  }

  // Get property price estimate
  async getPriceEstimate(propertyId) {
    return this.request(`/properties/${propertyId}/priceEstimate`);
  }

  // Get suburb information
  async getSuburbDetails(state, suburb, postcode) {
    return this.request(`/locations/suburbs/${state}/${suburb}/${postcode}`);
  }

  // Get suburb statistics
  async getSuburbStatistics(suburbId) {
    return this.request(`/suburbPerformanceStatistics/${suburbId}`);
  }

  // Get schools near a location
  async getSchoolsNearby(latitude, longitude, radius = 5000) {
    return this.request('/schools/_search', {
      method: 'POST',
      data: {
        coordinate: {
          lat: latitude,
          lon: longitude
        },
        radius: radius
      }
    });
  }

  // Get demographic data for a suburb
  async getDemographics(suburbId) {
    return this.request(`/demographics/${suburbId}`);
  }

  // Get points of interest near property
  async getPointsOfInterest(latitude, longitude) {
    return this.request('/locations/pointsOfInterest', {
      method: 'GET',
      params: {
        latitude,
        longitude,
        radius: 2000
      }
    });
  }
}

module.exports = new DomainApiService();