import API_BASE_URL from '../config/api';

/**
 *
 */
class ApiService {
  /**
   *
   */
  constructor() {
    this.baseURL = API_BASE_URL;
    this.token = localStorage.getItem('token');
  }

  /**
   *
   * @param endpoint
   * @param options
   */
  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...(this.token && { Authorization: `Bearer ${this.token}` }),
        ...options.headers,
      },
      ...options,
    };

    const response = await fetch(url, config);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'API Request Failed!');
    }

    return data;
  }

  // Auth Methods
  /**
   *
   * @param email
   * @param password
   */
  async login(email, password) {
    const response = await this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    this.token = response.data.token;
    localStorage.setItem('token', this.token);
    return response;
  }

  /**
   *
   * @param userData
   */
  async register(userData) {
    const response = await this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
    this.token = response.data.token;
    localStorage.setItem('token', this.token);
    return response;
  }

  /**
   *
   */
  logout() {
    this.token = null;
    localStorage.removeItem('token');
  }

  // User and User Profile Methods
  /**
   *
   */
  async getCurrentUser() {
    return this.request('/auth/me');
  }

  /**
   *
   */
  async getUserProfile() {
    // Get detailed user profile
    return this.request('/users/profile');
  }

  /**
   *
   * @param profileData
   */
  async updateUserProfile(profileData) {
    // Update user profile
    return this.request('/users/profile', {
      method: 'PUT',
      body: JSON.stringify(profileData),
    });
  }

  // Section-specific preference updates
  /**
   *
   * @param basicPrefs
   */
  async updateBasicPreferences(basicPrefs) {
    return this.request('/users/preferences', {
      method: 'PUT',
      body: JSON.stringify({ section: 'basic', ...basicPrefs }),
    });
  }

  /**
   *
   * @param advancedPrefs
   */
  async updateAdvancedPreferences(advancedPrefs) {
    return this.request('/users/preferences', {
      method: 'PUT',
      body: JSON.stringify({ section: 'advanced', ...advancedPrefs }),
    });
  }

  // Update just user profile info (name, email)
  /**
   *
   * @param profileData
   */
  async updateBasicProfile(profileData) {
    return this.request('/users/profile', {
      method: 'PUT',
      body: JSON.stringify(profileData),
    });
  }

  /**
   *
   */
  async getUserPreferences() {
    // Get user preferences
    return this.request('/users/preferences');
  }

  /**
   *
   * @param preferences
   */
  async updateUserPreferences(preferences) {
    // Update user preferences
    return this.request('/users/preferences', {
      method: 'PUT',
      body: JSON.stringify(preferences),
    });
  }

  // Search Methods
  /**
   *
   * @param type
   * @param query
   */
  async getSearchSuggestions(type, query) {
    return this.request(`/search/suggestions?type=${type}&query=${encodeURIComponent(query)}`);
  }

  /**
   *
   */
  async getRecommendedProperties() {
    // Get personalized recommendations
    return this.request('/recommendations', {
      cache: 'no-store',
    });
  }

  // Property Methods
  /**
   *
   * @param filters
   */
  async getProperties(filters = {}) {
    const queryString = new URLSearchParams(filters).toString();
    return this.request(`/properties?${queryString}`);
  }

  /**
   *
   * @param searchParams
   */
  async searchProperties(searchParams) {
    const queryString = new URLSearchParams(searchParams).toString();
    return this.request(`/search/properties?${queryString}`);
  }

  /**
   *
   * @param propertyId
   */
  async getProperty(propertyId) {
    return this.request(`/properties/${propertyId}`);
  }

  // Bookmarked/Saved Property Methods
  /**
   *
   */
  async getSavedProperties() {
    return this.request('/saved');
  }

  /**
   *
   * @param propertyId
   * @param notes
   */
  async saveProperty(propertyId, notes = '') {
    return this.request('/saved', {
      method: 'POST',
      body: JSON.stringify({ propertyId, notes }),
    });
  }

  /**
   *
   * @param propertyId
   */
  async unsaveProperty(propertyId) {
    return this.request(`/saved/${propertyId}`, {
      method: 'DELETE',
    });
  }

  /**
   *
   * @param propertyId
   */
  async checkIfPropertySaved(propertyId) {
    return this.request(`/saved/check/${propertyId}`);
  }

  /**
   *
   * @param propertyId
   * @param notes
   */
  async updateSavedPropertyNotes(propertyId, notes) {
    return this.request(`/saved/${propertyId}`, {
      method: 'PUT',
      body: JSON.stringify({ notes }),
    });
  }

  // Interaction Tracking Methods
  /**
   *
   * @param propertyId
   */
  async trackView(propertyId) {
    return this.request('/interactions/view', {
      method: 'POST',
      body: JSON.stringify({ propertyId }),
    });
  }

  /**
   *
   * @param propertyId
   */
  async trackSave(propertyId) {
    return this.request('/interactions/save', {
      method: 'POST',
      body: JSON.stringify({ propertyId }),
    });
  }

  /**
   *
   * @param searchQuery
   * @param filters
   */
  async trackSearch(searchQuery, filters) {
    return this.request('/interactions/search', {
      method: 'POST',
      body: JSON.stringify({ searchQuery, filters }),
    });
  }

  /**
   *
   * @param name
   */
  async getSuburbByName(name) {
    return this.request(`/suburbs/name/${encodeURIComponent(name)}`);
  }

  /**
   *
   * @param name
   * @param propertyType
   */
  async getSuburbPriceHistory(name, propertyType = 'house') {
    return this.request(
      `/suburbs/price-history/${encodeURIComponent(name)}?propertyType=${propertyType}`
    );
  }

  async getNearbyFacilities(propertyId) {
    return this.request(`/properties/${propertyId}/nearby-facilities`);
  }

  /**
   * Get nearby schools and facilities for a suburb
   * @param {string} suburbName 
   * @returns {Promise} API response with nearby schools and facilities
   */
  async getSuburbNearbyFacilities(suburbName) {
    return this.request(`/suburbs/${encodeURIComponent(suburbName)}/nearby-facilities`);
  }

  /**
   * Get Google Maps API configuration
   * @returns {Promise} API response with Google Maps API key
   */
  async getGoogleMapsConfig() {
    return this.request('/debug/google-maps-config');
  }

  /**
   * Geocode an address to get coordinates
   * @param {string} address - Property address
   * @param {string} suburb - Property suburb
   * @param {string} postcode - Property postcode (optional)
   * @returns {Promise} API response with latitude and longitude
   */
  async geocodeAddress(address, suburb, postcode) {
    return this.request('/debug/geocode', {
      method: 'POST',
      data: { address, suburb, postcode }
    });
  }
}

/*

Example Usage:

    // In a property details component
    const PropertyDetailsPage = ({ propertyId }) => {
    const [property, setProperty] = useState(null);
    const [isSaved, setIsSaved] = useState(false);

    useEffect(() => {
        const loadProperty = async () => {
        try {
            const [propertyResponse, savedResponse] = await Promise.all([
            ApiService.getProperty(propertyId),             // Just call these methods
            ApiService.checkIfPropertySaved(propertyId)     // Store response
            ]);
            
            setProperty(propertyResponse.data.property);
            setIsSaved(savedResponse.data.isSaved);
        } catch (error) {
            console.error('Error loading property:', error);
        }
        };

        loadProperty();
    }, [propertyId]);

    // ... rest of component
    };


*/
// eslint-disable-next-line import/no-anonymous-default-export
export default new ApiService();
