const domainApiService = require('./domainApiService');

class PropertyMetricsCalculator {
  // Calculate rental yield based on property and suburb data
  async calculateRentalYield(property, suburbStats) {
    try {
      // Get rental estimate from Domain
      const rentalData = await domainApiService.request(
        `/properties/${property.domainId}/rentalEstimate`
      );
      
      if (rentalData && rentalData.weeklyRent && property.price) {
        const annualRent = rentalData.weeklyRent * 52;
        const yield = (annualRent / property.price) * 100;
        return Math.round(yield * 10) / 10; // Round to 1 decimal
      }
      
      // Fallback calculation based on suburb averages
      if (suburbStats?.medianRent && property.price) {
        const annualRent = suburbStats.medianRent[property.propertyType] * 52;
        const yield = (annualRent / property.price) * 100;
        return Math.round(yield * 10) / 10;
      }
      
      // Default yields by property type
      const defaultYields = {
        apartment: 4.5,
        house: 3.5,
        townhouse: 4.0,
        villa: 3.8,
        studio: 5.0
      };
      
      return defaultYields[property.propertyType] || 4.0;
    } catch (error) {
      console.error('Error calculating rental yield:', error);
      return null;
    }
  }

  // Calculate capital growth potential based on historical data
  async calculateCapitalGrowthPotential(property, suburbStats) {
    try {
      if (suburbStats?.priceGrowth) {
        const growthRates = suburbStats.priceGrowth[property.propertyType] || {};
        
        // Weight recent growth more heavily
        const weights = { oneYear: 0.5, threeYear: 0.3, fiveYear: 0.2 };
        const weightedGrowth = 
          (growthRates.oneYear || 0) * weights.oneYear +
          (growthRates.threeYear || 0) * weights.threeYear +
          (growthRates.fiveYear || 0) * weights.fiveYear;
        
        return Math.round(weightedGrowth * 10) / 10;
      }
      
      // Default growth rates by suburb tier
      const suburbTier = this.getSuburbTier(property.suburb);
      const tierGrowth = {
        premium: 7.0,
        high: 5.5,
        mid: 4.5,
        affordable: 6.0 // Often higher growth potential
      };
      
      return tierGrowth[suburbTier] || 5.0;
    } catch (error) {
      console.error('Error calculating capital growth:', error);
      return null;
    }
  }

  // Calculate proximity to schools
  async calculateSchoolProximity(property) {
    try {
      const schools = await domainApiService.getSchoolsNearby(
        property.latitude,
        property.longitude,
        2000 // 2km radius
      );
      
      if (schools && schools.length > 0) {
        // Find closest school
        const closestSchool = schools.reduce((closest, school) => {
          return school.distance < closest.distance ? school : closest;
        }, schools[0]);
        
        return Math.round(closestSchool.distance * 10) / 10; // Convert to km
      }
      
      return null;
    } catch (error) {
      console.error('Error calculating school proximity:', error);
      return null;
    }
  }

  // Calculate proximity to public transport
  async calculateTransportProximity(property) {
    try {
      const poi = await domainApiService.getPointsOfInterest(
        property.latitude,
        property.longitude
      );
      
      if (poi && poi.transport) {
        const transportPoints = [
          ...poi.transport.trainStations || [],
          ...poi.transport.busStops || [],
          ...poi.transport.tramStops || [],
          ...poi.transport.ferryWharfs || []
        ];
        
        if (transportPoints.length > 0) {
          const closest = transportPoints.reduce((closest, point) => {
            return point.distance < closest.distance ? point : closest;
          }, transportPoints[0]);
          
          return Math.round(closest.distance * 10) / 10; // Convert to km
        }
      }
      
      return null;
    } catch (error) {
      console.error('Error calculating transport proximity:', error);
      return null;
    }
  }

  getSuburbTier(suburbName) {
    const suburbTiers = {
      premium: ['Mosman', 'Double Bay', 'Vaucluse', 'Rose Bay', 'Point Piper'],
      high: ['Surry Hills', 'Manly', 'Chatswood', 'North Sydney', 'Balmain'],
      mid: ['Newtown', 'Parramatta', 'Hurstville', 'Cronulla', 'Ryde'],
      affordable: ['Blacktown', 'Liverpool', 'Auburn', 'Bankstown', 'Penrith']
    };
    
    for (const [tier, suburbs] of Object.entries(suburbTiers)) {
      if (suburbs.includes(suburbName)) return tier;
    }
    
    return 'mid'; // Default tier
  }
}

module.exports = new PropertyMetricsCalculator();