require('dotenv').config();
const domainDataImporter = require('../utils/domainApi/domainDataImporter');
const { prisma } = require('../config/database');

async function importDomainData() {
  // List of suburbs to import
  const targetSuburbs = [
    'Sydney', 'Bondi', 'Paddington', 'Mosman', 'Surry Hills',
    'Newtown', 'Parramatta', 'Chatswood', 'Manly', 'Cronulla',
    'Hurstville', 'Blacktown', 'Liverpool', 'Auburn', 'Strathfield'
  ];

  const options = {
    maxPropertiesPerSuburb: 100,
    filters: {
      minPrice: 300000,
      maxPrice: 5000000,
      propertyTypes: ['House', 'Apartment', 'Townhouse', 'Villa'],
      listingType: 'Sale'
    }
  };

  try {
    await prisma.$connect();
    
    const results = await domainDataImporter.importPropertiesForSuburbs(
      targetSuburbs, 
      options
    );
    
  } catch (error) {
    console.error('Import failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Run if called directly
if (require.main === module) {
  importDomainData();
}

module.exports = { importDomainData };