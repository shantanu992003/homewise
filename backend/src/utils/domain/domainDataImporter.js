const { prisma } = require('../../config/database');
const domainApiService = require('./domainApiService');
const domainDataTransformer = require('./domainDataTransformer');
const propertyMetricsCalculator = require('./propertyMetricsCalculator');

class DomainDataImporter {
  constructor() {
    this.batchSize = 50;
    this.rateLimitDelay = 100; // ms between API calls
  }

  // Main import function
  async importPropertiesForSuburbs(suburbs, options = {}) {
    const results = {
      suburbs: { created: 0, updated: 0 },
      properties: { created: 0, updated: 0, failed: 0 }
    };

    for (const suburbName of suburbs) {
      try {
        await this.importSuburbData(suburbName, options, results);
        await this.delay(this.rateLimitDelay);
      } catch (error) {
        console.error(`Failed to import data for ${suburbName}:`, error);
      }
    }
    return results;
  }

  async importSuburbData(suburbName, options, results) {
    // Get suburb details from Domain
    const suburbData = await domainApiService.getSuburbDetails('NSW', suburbName, null);
    if (!suburbData) {
      console.warn(`Suburb ${suburbName} not found in Domain API`);
      return;
    }

    // Get suburb statistics
    const statistics = await domainApiService.getSuburbStatistics(suburbData.id);
    
    // Transform and save suburb
    const transformedSuburb = domainDataTransformer.transformSuburb(suburbData, statistics);
    const savedSuburb = await this.upsertSuburb(transformedSuburb, results);

    // Search for properties in this suburb
    const listings = await domainApiService.searchListings({
      suburbs: [`${suburbName}, NSW`],
      pageSize: options.maxPropertiesPerSuburb || 50,
      ...options.filters
    });
    // Process listings in batches
    for (let i = 0; i < listings.length; i += this.batchSize) {
      const batch = listings.slice(i, i + this.batchSize);
      await this.processBatch(batch, savedSuburb, results);
    }
  }

  async processBatch(listings, suburb, results) {
    const promises = listings.map(async (listing) => {
      try {
        // Get detailed property data
        const propertyDetails = await domainApiService.getPropertyDetails(listing.id);
        await this.delay(this.rateLimitDelay);

        // Transform listing data
        const transformedProperty = domainDataTransformer.transformListing(propertyDetails);
        
        // Calculate metrics
        const metrics = await this.calculatePropertyMetrics(transformedProperty, suburb);
        
        // Combine data
        const propertyData = {
          ...transformedProperty,
          ...metrics,
          domainId: listing.id // Store Domain ID for future updates
        };

        // Save to database
        await this.upsertProperty(propertyData, results);
      } catch (error) {
        console.error(`Failed to process listing ${listing.id}:`, error);
        results.properties.failed++;
      }
    });

    await Promise.all(promises);
  }

  async calculatePropertyMetrics(property, suburb) {
    const [rentalYield, capitalGrowth, schoolProximity, transportProximity] = await Promise.all([
      propertyMetricsCalculator.calculateRentalYield(property, suburb),
      propertyMetricsCalculator.calculateCapitalGrowthPotential(property, suburb),
      propertyMetricsCalculator.calculateSchoolProximity(property),
      propertyMetricsCalculator.calculateTransportProximity(property)
    ]);

    return {
      rentalYield,
      capitalGrowthPotential: capitalGrowth,
      schoolProximity,
      transportProximity
    };
  }

  async upsertSuburb(suburbData, results) {
    try {
      const existing = await prisma.suburb.findUnique({
        where: { name: suburbData.name }
      });

      if (existing) {
        const updated = await prisma.suburb.update({
          where: { name: suburbData.name },
          data: suburbData
        });
        results.suburbs.updated++;
        return updated;
      } else {
        const created = await prisma.suburb.create({
          data: suburbData
        });
        results.suburbs.created++;
        return created;
      }
    } catch (error) {
      console.error(`Failed to upsert suburb ${suburbData.name}:`, error);
      throw error;
    }
  }

  async upsertProperty(propertyData, results) {
    try {
      // Check if property exists by address and suburb
      const existing = await prisma.property.findFirst({
        where: {
          address: propertyData.address,
          suburb: propertyData.suburb
        }
      });

      if (existing) {
        await prisma.property.update({
          where: { id: existing.id },
          data: propertyData
        });
        results.properties.updated++;
      } else {
        await prisma.property.create({
          data: propertyData
        });
        results.properties.created++;
      }
    } catch (error) {
      console.error(`Failed to upsert property ${propertyData.address}:`, error);
      results.properties.failed++;
    }
  }

  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

module.exports = new DomainDataImporter();