class DomainDataTransformer {
  // Transform Domain listing to database property format
  transformListing(domainListing) {
    const property = {
      address: this.formatAddress(domainListing.propertyDetails),
      suburb: domainListing.propertyDetails.suburb,
      postcode: domainListing.propertyDetails.postcode,
      price: this.extractPrice(domainListing.priceDetails),
      propertyType: this.mapPropertyType(domainListing.propertyDetails.propertyType),
      bedrooms: domainListing.propertyDetails.bedrooms || 0,
      bathrooms: domainListing.propertyDetails.bathrooms || 0,
      carSpaces: domainListing.propertyDetails.carspaces || 0,
      landSize: domainListing.propertyDetails.landArea || null,
      description: domainListing.headline || domainListing.summaryDescription,
      features: this.extractFeatures(domainListing.propertyDetails.features),
      images: this.extractImages(domainListing.media),
      latitude: domainListing.propertyDetails.latitude,
      longitude: domainListing.propertyDetails.longitude,
      // These will be calculated separately
      capitalGrowthPotential: null,
      rentalYield: null,
      schoolProximity: null,
      transportProximity: null
    };

    return property;
  }

  formatAddress(propertyDetails) {
    const parts = [];
    if (propertyDetails.unitNumber) parts.push(`Unit ${propertyDetails.unitNumber}`);
    if (propertyDetails.streetNumber) parts.push(propertyDetails.streetNumber);
    if (propertyDetails.street) parts.push(propertyDetails.street);
    return parts.join(' ');
  }

  extractPrice(priceDetails) {
    if (priceDetails.price) return priceDetails.price;
    if (priceDetails.displayPrice) {
      // Extract numeric value from display price
      const match = priceDetails.displayPrice.match(/\$?([\d,]+)/);
      if (match) return parseInt(match[1].replace(/,/g, ''));
    }
    // Use midpoint of price range if available
    if (priceDetails.priceFrom && priceDetails.priceTo) {
      return Math.round((priceDetails.priceFrom + priceDetails.priceTo) / 2);
    }
    return priceDetails.priceFrom || priceDetails.priceTo || 0;
  }

  mapPropertyType(domainType) {
    const typeMap = {
      'House': 'house',
      'Apartment': 'apartment',
      'Unit': 'apartment',
      'Flat': 'apartment',
      'Townhouse': 'townhouse',
      'Villa': 'villa',
      'Studio': 'studio',
      'Penthouse': 'apartment',
      'Duplex': 'townhouse'
    };
    return typeMap[domainType] || 'house';
  }

  extractFeatures(domainFeatures = {}) {
    const features = [];
    
    if (domainFeatures.parking) features.push('parking');
    if (domainFeatures.garageSpaces > 0) features.push('garage');
    if (domainFeatures.airConditioning) features.push('air_conditioning');
    if (domainFeatures.pool) features.push('pool');
    if (domainFeatures.gym) features.push('gym');
    if (domainFeatures.balcony) features.push('balcony');
    if (domainFeatures.outdoorArea) features.push('garden');
    if (domainFeatures.ensuite) features.push('ensuite');
    if (domainFeatures.dishwasher) features.push('dishwasher');
    if (domainFeatures.study) features.push('study');
    if (domainFeatures.fireplace) features.push('fireplace');
    if (domainFeatures.floorboards) features.push('floorboards');
    if (domainFeatures.secureParking) features.push('security');
    
    return features;
  }

  extractImages(media = []) {
    return media
      .filter(item => item.type === 'photo')
      .sort((a, b) => a.order - b.order)
      .slice(0, 10) // Limit to 10 images
      .map(item => item.url);
  }

  // Transform Domain suburb data to database format
  transformSuburb(domainSuburb, statistics) {
    return {
      name: domainSuburb.name,
      postcode: domainSuburb.postcode,
      state: domainSuburb.state,
      description: this.generateSuburbDescription(domainSuburb, statistics),
      medianHousePrice: statistics?.medianSoldPrice?.house || null,
      medianUnitPrice: statistics?.medianSoldPrice?.unit || null,
      population: domainSuburb.population || null,
      schoolRating: this.calculateSchoolRating(domainSuburb.schools),
      transportScore: this.calculateTransportScore(domainSuburb.transport),
      amenityScore: this.calculateAmenityScore(domainSuburb.amenities),
      crimeRate: statistics?.crimeRate || null,
      unemploymentRate: statistics?.unemploymentRate || null,
      latitude: domainSuburb.center.lat,
      longitude: domainSuburb.center.lon
    };
  }

  generateSuburbDescription(suburb, statistics) {
    const parts = [];
    
    if (suburb.description) {
      parts.push(suburb.description);
    } else {
      parts.push(`${suburb.name} is a suburb in ${suburb.state}, Australia.`);
    }
    
    if (statistics?.medianSoldPrice?.house) {
      parts.push(`The median house price is $${statistics.medianSoldPrice.house.toLocaleString()}.`);
    }
    
    if (suburb.distanceFromCBD) {
      parts.push(`Located ${suburb.distanceFromCBD}km from the CBD.`);
    }
    
    return parts.join(' ');
  }

  calculateSchoolRating(schools = []) {
    if (!schools.length) return null;
    
    const avgScore = schools.reduce((sum, school) => {
      return sum + (school.score || 0);
    }, 0) / schools.length;
    
    return Math.round(avgScore * 10) / 10; // Round to 1 decimal
  }

  calculateTransportScore(transport = {}) {
    let score = 5; // Base score
    
    if (transport.trainStations?.length) score += 2;
    if (transport.busStops?.length > 5) score += 1;
    if (transport.tramStops?.length) score += 1;
    if (transport.ferryWharfs?.length) score += 1;
    
    return Math.min(score, 10); // Cap at 10
  }

  calculateAmenityScore(amenities = {}) {
    let score = 5; // Base score
    
    if (amenities.shoppingCenters?.length) score += 1;
    if (amenities.hospitals?.length) score += 1;
    if (amenities.parks?.length > 3) score += 1;
    if (amenities.restaurants?.length > 10) score += 1;
    if (amenities.cafes?.length > 5) score += 1;
    
    return Math.min(score, 10); // Cap at 10
  }
}

module.exports = new DomainDataTransformer();