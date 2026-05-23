/**
 * Property scraper utility class for generating realistic property listings
 * @class PropertyScraper
 */
class PropertyScraper {
  /**
   * Creates an instance of PropertyScraper
   * @constructor
   */
  constructor() {
    // No network configuration needed anymore
  }

  /**
   * Generates realistic property listings for a given suburb
   * @param {string} suburbName - Name of the suburb
   * @param {string} postcode - Postcode of the suburb
   * @param {number} count - Number of properties to generate
   * @returns {Array} Array of generated property objects
   */
  generateFallbackProperties(suburbName, postcode, count) {
    const properties = [];

    for (let i = 0; i < count; i++) {
      const propertyType = this.getRandomPropertyType(suburbName);
      properties.push({
        address: this.generateRealisticAddress(suburbName),
        suburb: suburbName,
        postcode,
        price: this.generateRealisticPrice(suburbName, propertyType),
        propertyType,
        bedrooms: this.generateBedrooms(propertyType),
        bathrooms: this.generateBathrooms(propertyType),
        carSpaces: this.generateCarSpaces(propertyType),
        landSize: this.generateLandSize(propertyType),
        description: null,
        features: this.generateFeatures(propertyType),
        images: this.generatePropertyImages(),
      });
    }

    return properties;
  }

  /**
   * Generates a realistic street address for the given suburb
   * @param {string} suburbName - Name of the suburb
   * @returns {string} Generated street address
   */
  generateRealisticAddress(suburbName) {
    const streetNumbers = [
      Math.floor(Math.random() * 200) + 1,
      `${Math.floor(Math.random() * 50) + 1}/${Math.floor(Math.random() * 200) + 1}`,
      `Unit ${Math.floor(Math.random() * 50) + 1}, ${Math.floor(Math.random() * 200) + 1}`,
    ];

    const streetNames = [
      'George Street',
      'King Street',
      'Queen Street',
      'Collins Street',
      'Elizabeth Street',
      'William Street',
      'Oxford Street',
      'Crown Street',
      'Park Avenue',
      'Victoria Road',
      'Church Street',
      'High Street',
      'Main Street',
      'Ocean Drive',
      'Harbour View',
      'Beach Road',
      'Forest Way',
      'River Road',
      'Hill Street',
      'Valley Road',
      'Garden Avenue',
      'Lake Drive',
      'Mountain View',
      'Bay Street',
      'Coast Road',
    ];

    const streetNumber = streetNumbers[Math.floor(Math.random() * streetNumbers.length)];
    const streetName = streetNames[Math.floor(Math.random() * streetNames.length)];

    return `${streetNumber} ${streetName}`;
  }

  /**
   * Determines appropriate property type based on suburb characteristics
   * @param {string} suburbName - Name of the suburb
   * @returns {string} Property type (apartment, house, townhouse, villa)
   */
  getRandomPropertyType(suburbName) {
    // Inner suburbs have more apartments, outer suburbs more houses
    const innerSuburbs = [
      'Sydney',
      'Surry Hills',
      'Paddington',
      'Darlinghurst',
      'Newtown',
      'Glebe',
    ];
    const beachSuburbs = ['Bondi', 'Manly', 'Cronulla', 'Freshwater'];

    if (innerSuburbs.includes(suburbName)) {
      const types = ['apartment', 'apartment', 'apartment', 'townhouse', 'house'];
      return types[Math.floor(Math.random() * types.length)];
    } else if (beachSuburbs.includes(suburbName)) {
      const types = ['apartment', 'house', 'townhouse', 'villa'];
      return types[Math.floor(Math.random() * types.length)];
    } else {
      const types = ['house', 'house', 'townhouse', 'apartment'];
      return types[Math.floor(Math.random() * types.length)];
    }
  }

  generateRealisticPrice(suburbName, propertyType) {
    // Define base prices by suburb tier and property type
    const suburbTiers = {
      Sydney: 'premium',
      Bondi: 'premium',
      Paddington: 'premium',
      Mosman: 'premium',
      'Double Bay': 'premium',
      'Rose Bay': 'premium',
      Vaucluse: 'premium',
      'Palm Beach': 'premium',
      'Surry Hills': 'high',
      Manly: 'high',
      Chatswood: 'high',
      'North Sydney': 'high',
      'Neutral Bay': 'high',
      Balmain: 'high',
      Rozelle: 'high',
      Glebe: 'high',
      Newtown: 'mid',
      Parramatta: 'mid',
      Cronulla: 'mid',
      Hurstville: 'mid',
      Blacktown: 'affordable',
      Liverpool: 'affordable',
      Auburn: 'affordable',
    };

    const tier = suburbTiers[suburbName] || 'mid';

    const basePrices = {
      premium: {
        apartment: 1200000,
        house: 2500000,
        townhouse: 1800000,
        villa: 3000000,
        studio: 800000,
      },
      high: {
        apartment: 900000,
        house: 1800000,
        townhouse: 1400000,
        villa: 2200000,
        studio: 650000,
      },
      mid: { apartment: 650000, house: 1200000, townhouse: 950000, villa: 1600000, studio: 450000 },
      affordable: {
        apartment: 450000,
        house: 800000,
        townhouse: 650000,
        villa: 1100000,
        studio: 350000,
      },
    };

    const basePrice = basePrices[tier][propertyType] || basePrices[tier]['house'];
    const variation = 0.7 + Math.random() * 0.6; // 0.7 to 1.3

    return Math.round((basePrice * variation) / 10000) * 10000; // Round to nearest 10k
  }

  generateBedrooms(propertyType) {
    const ranges = {
      studio: [0, 1],
      apartment: [1, 3],
      townhouse: [2, 4],
      house: [2, 5],
      villa: [3, 6],
    };

    const range = ranges[propertyType] || [2, 4];
    return Math.floor(Math.random() * (range[1] - range[0] + 1)) + range[0];
  }

  generateBathrooms(propertyType) {
    const ranges = {
      studio: [1, 1],
      apartment: [1, 2],
      townhouse: [1, 3],
      house: [1, 4],
      villa: [2, 5],
    };

    const range = ranges[propertyType] || [1, 3];
    return Math.floor(Math.random() * (range[1] - range[0] + 1)) + range[0];
  }

  generateCarSpaces(propertyType) {
    const ranges = {
      studio: [0, 1],
      apartment: [0, 2],
      townhouse: [1, 2],
      house: [1, 3],
      villa: [2, 4],
    };

    const range = ranges[propertyType] || [1, 2];
    return Math.floor(Math.random() * (range[1] - range[0] + 1)) + range[0];
  }

  generateLandSize(propertyType) {
    const landSizeRanges = {
      studio: [25, 60],
      apartment: [25, 150],
      townhouse: [80, 250],
      house: [250, 800],
      villa: [400, 1200],
    };

    const range = landSizeRanges[propertyType] || [60, 300];

    if (!range) {
      return null;
    }

    const [min, max] = range;
    const landSize = Math.floor(Math.random() * (max - min + 1)) + min;

    return landSize;
  }

  generateFeatures(propertyType) {
    const allFeatures = {
      apartment: [
        'parking',
        'gym',
        'pool',
        'balcony',
        'air_conditioning',
        'dishwasher',
        'elevator',
        'security',
      ],
      house: [
        'parking',
        'garden',
        'garage',
        'air_conditioning',
        'dishwasher',
        'fireplace',
        'study',
        'deck',
      ],
      townhouse: [
        'parking',
        'courtyard',
        'garage',
        'air_conditioning',
        'dishwasher',
        'balcony',
        'study',
      ],
      villa: [
        'parking',
        'garden',
        'pool',
        'garage',
        'air_conditioning',
        'dishwasher',
        'fireplace',
        'study',
        'wine_cellar',
      ],
      studio: ['parking', 'gym', 'pool', 'air_conditioning', 'dishwasher'],
    };

    const possibleFeatures = allFeatures[propertyType] || allFeatures['house'];
    const featureCount = Math.floor(Math.random() * 4) + 2; // 2-5 features

    return possibleFeatures.sort(() => 0.5 - Math.random()).slice(0, featureCount);
  }

  // generatePropertyImages() {
  //   const images = [
  //     'https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=800&h=600&fit=crop&crop=center',
  //     'https://images.unsplash.com/photo-1605146769289-440113cc3d00?w=800&h=600&fit=crop&crop=center',
  //     'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800&h=600&fit=crop&crop=center',
  //     'https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=800&h=600&fit=crop&crop=center',
  //     'https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=800&h=600&fit=crop&crop=center'
  //   ];

  //   const imageCount = Math.floor(Math.random() * 3) + 1; // 1-3 images
  //   return images.slice(0, imageCount);
  // }
}

module.exports = PropertyScraper;
