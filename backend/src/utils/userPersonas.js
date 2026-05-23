/**
 * User persona utility for generating realistic user data and behavior patterns
 * @fileoverview Defines user types, preferences, and interaction patterns for seeding
 */

const bcrypt = require('bcryptjs');
const { faker } = require('@faker-js/faker');

/**
 * Array of predefined user personas with realistic preferences and behavior patterns
 * @type {Array<Object>}
 * @property {string} type - Persona type identifier
 * @property {string} name - Example name for the persona
 * @property {string} email - Example email for the persona
 * @property {Object} preferences - Property search preferences
 * @property {Object} behaviorPattern - User interaction behavior patterns
 */
const userPersonas = [
  {
    type: 'young_professional',
    name: 'Alex Chen',
    email: 'alex.chen@email.com',
    preferences: {
      minPrice: 500000,
      maxPrice: 1200000,
      preferredSuburbs: ['Surry Hills', 'Newtown', 'Glebe', 'Paddington'],
      propertyTypes: ['apartment', 'studio'],
      minBedrooms: 1,
      maxBedrooms: 2,
      rentalYieldEnabled: true,
      rentalYieldMin: 4.0,
      transportProximityEnabled: true,
      transportProximityMax: 2.0,
      schoolProximityEnabled: false,
    },
    behaviorPattern: {
      viewsPerSession: [3, 8],
      explorationRate: 0.05,
      saveRate: 0.15, // saves 15% of viewed properties
      preferredPropertyTypes: ['apartment', 'studio'],
      focusAreas: ['transport', 'nightlife', 'cafes'],
    },
  },
  {
    type: 'young_family',
    name: 'Sarah & Mike Johnson',
    email: 'johnson.family@email.com',
    preferences: {
      minPrice: 800000,
      maxPrice: 1800000,
      preferredSuburbs: ['Chatswood', 'Lane Cove', 'Neutral Bay', 'Manly', 'Cronulla'],
      propertyTypes: ['house', 'townhouse'],
      minBedrooms: 3,
      maxBedrooms: 4,
      schoolProximityEnabled: true,
      schoolProximityMax: 2.0,
      transportProximityEnabled: true,
      transportProximityMax: 3.0,
      rentalYieldEnabled: false,
    },
    behaviorPattern: {
      viewsPerSession: [5, 12],
      explorationRate: 0.2,
      saveRate: 0.25,
      preferredPropertyTypes: ['house', 'townhouse'],
      focusAreas: ['schools', 'parks', 'family_facilities'],
    },
  },
  {
    type: 'affluent_couple',
    name: 'Robert & Victoria Hamilton',
    email: 'hamilton.couple@email.com',
    preferences: {
      minPrice: 2000000,
      maxPrice: 5000000,
      preferredSuburbs: ['Mosman', 'Double Bay', 'Rose Bay', 'Vaucluse', 'Palm Beach'],
      propertyTypes: ['house', 'villa'],
      minBedrooms: 3,
      maxBedrooms: 6,
      capitalGrowthPotentialEnabled: true,
      capitalGrowthPotentialMin: 7.0,
      schoolProximityEnabled: true,
      schoolProximityMax: 5.0,
    },
    behaviorPattern: {
      viewsPerSession: [2, 6],
      explorationRate: 0.05,
      saveRate: 0.3,
      preferredPropertyTypes: ['house', 'villa'],
      focusAreas: ['luxury', 'views', 'privacy'],
    },
  },
  {
    type: 'first_home_buyer',
    name: 'Emma Wilson',
    email: 'emma.wilson@email.com',
    preferences: {
      minPrice: 400000,
      maxPrice: 900000,
      preferredSuburbs: ['Blacktown', 'Liverpool', 'Auburn', 'Hurstville', 'Parramatta'],
      propertyTypes: ['apartment', 'townhouse'],
      minBedrooms: 1,
      maxBedrooms: 3,
      transportProximityEnabled: true,
      transportProximityMax: 2.0,
      capitalGrowthPotentialEnabled: true,
      capitalGrowthPotentialMin: 5.0,
    },
    behaviorPattern: {
      viewsPerSession: [8, 15],
      explorationRate: 0.15,
      saveRate: 0.2,
      preferredPropertyTypes: ['apartment', 'townhouse'],
      focusAreas: ['affordability', 'growth_potential', 'transport'],
    },
  },
  {
    type: 'downsizer',
    name: 'Margaret & David Thompson',
    email: 'thompson.retired@email.com',
    preferences: {
      minPrice: 800000,
      maxPrice: 1500000,
      preferredSuburbs: ['Manly', 'Neutral Bay', 'Lane Cove', 'Cronulla'],
      propertyTypes: ['apartment', 'villa'],
      minBedrooms: 2,
      maxBedrooms: 3,
      schoolProximityEnabled: false,
      transportProximityEnabled: true,
      transportProximityMax: 1.0,
    },
    behaviorPattern: {
      viewsPerSession: [3, 7],
      explorationRate: 0.2,
      saveRate: 0.35,
      preferredPropertyTypes: ['apartment', 'villa'],
      focusAreas: ['convenience', 'maintenance_free', 'accessibility'],
    },
  },
  {
    type: 'investor',
    name: 'James Park',
    email: 'james.park.investor@email.com',
    preferences: {
      minPrice: 500000,
      maxPrice: 1200000,
      preferredSuburbs: ['Parramatta', 'Hurstville', 'Blacktown', 'Liverpool', 'Chatswood'],
      propertyTypes: ['apartment', 'townhouse'],
      minBedrooms: 1,
      maxBedrooms: 3,
      rentalYieldEnabled: true,
      rentalYieldMin: 5.0,
      capitalGrowthPotentialEnabled: true,
      capitalGrowthPotentialMin: 6.0,
      transportProximityEnabled: true,
      transportProximityMax: 2.0,
    },
    behaviorPattern: {
      viewsPerSession: [10, 20],
      explorationRate: 0.05,
      saveRate: 0.12,
      preferredPropertyTypes: ['apartment', 'townhouse'],
      focusAreas: ['yield', 'growth', 'tenant_appeal'],
    },
  },
  {
    type: 'young_professional',
    name: 'Charlotte Wu',
    email: 'charlotte.wu@domain.com',
    preferences: {
      minPrice: 600000,
      maxPrice: 1400000,
      preferredSuburbs: ['Surry Hills', 'Redfern', 'Ultimo', 'Darlinghurst'],
      propertyTypes: ['apartment', 'studio'],
      minBedrooms: 1,
      maxBedrooms: 2,
      transportProximityEnabled: true,
      transportProximityMax: 1.5,
      rentalYieldEnabled: false,
      schoolProximityEnabled: false,
    },
    behaviorPattern: {
      viewsPerSession: [4, 10],
      explorationRate: 0.3,
      saveRate: 0.12,
      preferredPropertyTypes: ['apartment', 'studio'],
      focusAreas: ['cafes', 'coworking', 'city_views'],
    },
  },
  {
    type: 'young_professional',
    name: 'Ethan Tan',
    email: 'ethan.tan@domain.com',
    preferences: {
      minPrice: 550000,
      maxPrice: 1250000,
      preferredSuburbs: ['Glebe', 'Newtown', 'Enmore', 'Marrickville'],
      propertyTypes: ['apartment', 'townhouse'],
      minBedrooms: 1,
      maxBedrooms: 2,
      transportProximityEnabled: true,
      transportProximityMax: 2.0,
      rentalYieldEnabled: true,
      rentalYieldMin: 4.5,
      schoolProximityEnabled: false,
    },
    behaviorPattern: {
      viewsPerSession: [5, 9],
      explorationRate: 0.3,
      saveRate: 0.1,
      preferredPropertyTypes: ['apartment', 'townhouse'],
      focusAreas: ['public_transport', 'nightlife', 'fitness'],
    },
  },
  {
    type: 'young_family',
    name: 'Jessica & Mark Evans',
    email: 'jessica.mark.evans@domain.com',
    preferences: {
      minPrice: 900000,
      maxPrice: 2000000,
      preferredSuburbs: ['Chatswood', 'Lane Cove', 'Artarmon', 'North Ryde'],
      propertyTypes: ['house', 'townhouse'],
      minBedrooms: 3,
      maxBedrooms: 5,
      schoolProximityEnabled: true,
      schoolProximityMax: 1.5,
      transportProximityEnabled: true,
      transportProximityMax: 3.0,
      rentalYieldEnabled: false,
    },
    behaviorPattern: {
      viewsPerSession: [6, 14],
      explorationRate: 0.2,
      saveRate: 0.28,
      preferredPropertyTypes: ['house', 'townhouse'],
      focusAreas: ['schools', 'parks', 'yards'],
    },
  },
  {
    type: 'young_family',
    name: 'Rebecca & John Carter',
    email: 'rebecca.john.carter@domain.com',
    preferences: {
      minPrice: 850000,
      maxPrice: 1750000,
      preferredSuburbs: ['Beecroft', 'Cheltenham', 'Epping', 'Carlingford'],
      propertyTypes: ['house', 'villa', 'townhouse'],
      minBedrooms: 3,
      maxBedrooms: 4,
      schoolProximityEnabled: true,
      schoolProximityMax: 2.0,
      transportProximityEnabled: true,
      transportProximityMax: 2.5,
      rentalYieldEnabled: false,
    },
    behaviorPattern: {
      viewsPerSession: [5, 11],
      explorationRate: 0.25,
      saveRate: 0.22,
      preferredPropertyTypes: ['house', 'villa'],
      focusAreas: ['family_amenities', 'quiet_streets', 'gardens'],
    },
  },

  {
    type: 'affluent_couple',
    name: 'William & Isabella King',
    email: 'william.isabella.king@domain.com',
    preferences: {
      minPrice: 3000000,
      maxPrice: 8000000,
      preferredSuburbs: ['Mosman', 'Vaucluse', 'Point Piper', 'Double Bay'],
      propertyTypes: ['villa', 'house'],
      minBedrooms: 4,
      maxBedrooms: 8,
      capitalGrowthPotentialEnabled: true,
      capitalGrowthPotentialMin: 7.5,
      schoolProximityEnabled: true,
      schoolProximityMax: 5.0,
    },
    behaviorPattern: {
      viewsPerSession: [2, 5],
      explorationRate: 0.05,
      saveRate: 0.35,
      preferredPropertyTypes: ['villa', 'house'],
      focusAreas: ['harbour_views', 'luxury_finishes', 'privacy'],
    },
  },
  {
    type: 'affluent_couple',
    name: 'Lucas & Olivia Reynolds',
    email: 'lucas.olivia.reynolds@domain.com',
    preferences: {
      minPrice: 2500000,
      maxPrice: 7000000,
      preferredSuburbs: ['Rose Bay', 'Bellevue Hill', 'Pokolbin', 'Elizabeth Bay'],
      propertyTypes: ['villa', 'house', 'townhouse'],
      minBedrooms: 3,
      maxBedrooms: 7,
      capitalGrowthPotentialEnabled: true,
      capitalGrowthPotentialMin: 6.5,
      schoolProximityEnabled: true,
      schoolProximityMax: 4.0,
    },
    behaviorPattern: {
      viewsPerSession: [3, 6],
      explorationRate: 0.05,
      saveRate: 0.32,
      preferredPropertyTypes: ['villa', 'townhouse'],
      focusAreas: ['vineyard_views', 'waterfront', 'high_end_fixtures'],
    },
  },
  {
    type: 'first_home_buyer',
    name: 'Mia Thompson',
    email: 'mia.thompson@domain.com',
    preferences: {
      minPrice: 350000,
      maxPrice: 850000,
      preferredSuburbs: ['Bankstown', 'Cabramatta', 'Lidcombe', 'Punchbowl'],
      propertyTypes: ['apartment', 'townhouse'],
      minBedrooms: 1,
      maxBedrooms: 3,
      transportProximityEnabled: true,
      transportProximityMax: 2.0,
      capitalGrowthPotentialEnabled: true,
      capitalGrowthPotentialMin: 5.0,
    },
    behaviorPattern: {
      viewsPerSession: [7, 14],
      saveRate: 0.18,
      explorationRate: 0.1,
      preferredPropertyTypes: ['apartment', 'townhouse'],
      focusAreas: ['affordability', 'growth_potential', 'public_transport'],
    },
  },
  {
    type: 'first_home_buyer',
    name: 'Noah Wilson',
    email: 'noah.wilson@domain.com',
    preferences: {
      minPrice: 380000,
      maxPrice: 920000,
      preferredSuburbs: ['Fairfield', 'Auburn', 'Guildford', 'Granville'],
      propertyTypes: ['apartment', 'studio'],
      minBedrooms: 1,
      maxBedrooms: 2,
      transportProximityEnabled: true,
      transportProximityMax: 1.5,
      capitalGrowthPotentialEnabled: true,
      capitalGrowthPotentialMin: 5.5,
    },
    behaviorPattern: {
      viewsPerSession: [8, 16],
      explorationRate: 0.1,
      saveRate: 0.2,
      preferredPropertyTypes: ['apartment', 'studio'],
      focusAreas: ['starter_home', 'budget_friendly', 'near_train'],
    },
  },
  {
    type: 'student',
    name: 'Liam Nguyen',
    email: 'liam.nguyen@studentmail.com',
    preferences: {
      minPrice: 200000,
      maxPrice: 450000,
      preferredSuburbs: ['Ultimo', 'Darlinghurst', 'Redfern', 'Newtown'],
      propertyTypes: ['studio', 'apartment'],
      minBedrooms: 0,
      maxBedrooms: 1,
      transportProximityEnabled: true,
      transportProximityMax: 1.0,
      rentalYieldEnabled: false,
      capitalGrowthPotentialEnabled: false,
      schoolProximityEnabled: false,
    },
    behaviorPattern: {
      explorationRate: 0.3, // 30% random picks
      viewsPerSession: [10, 20],
      saveRate: 0.05,
      preferredPropertyTypes: ['studio', 'apartment'],
      focusAreas: ['affordability', 'nightlife', 'transport'],
    },
  },

  {
    type: 'weekend_home_seeker',
    name: 'Oliver Green',
    email: 'oliver.green@leisurehomes.com',
    preferences: {
      minPrice: 600000,
      maxPrice: 2000000,
      preferredSuburbs: ['Palm Beach', 'Avalon Beach', 'Coogee', 'Cronulla'],
      propertyTypes: ['house', 'villa'],
      minBedrooms: 2,
      maxBedrooms: 3,
      transportProximityEnabled: false,
      schoolProximityEnabled: false,
      rentalYieldEnabled: false,
      capitalGrowthPotentialEnabled: false,
    },
    behaviorPattern: {
      explorationRate: 0.25,
      viewsPerSession: [1, 4],
      saveRate: 0.1,
      preferredPropertyTypes: ['house', 'villa'],
      focusAreas: ['beach', 'scenic', 'relaxation'],
    },
  },

  {
    type: 'remote_professional',
    name: 'Nina Wang',
    email: 'nina.wang@remoteworker.io',
    preferences: {
      minPrice: 700000,
      maxPrice: 1800000,
      preferredSuburbs: ['Penrith', 'Campbelltown', 'Parramatta', 'Blacktown'],
      propertyTypes: ['house', 'townhouse'],
      minBedrooms: 3,
      maxBedrooms: 4,
      transportProximityEnabled: false,
      schoolProximityEnabled: false,
      rentalYieldEnabled: false,
      capitalGrowthPotentialEnabled: true,
      capitalGrowthPotentialMin: 5.0,
    },
    behaviorPattern: {
      explorationRate: 0.2,
      viewsPerSession: [5, 12],
      saveRate: 0.15,
      preferredPropertyTypes: ['house', 'townhouse'],
      focusAreas: ['workspace', 'connectivity', 'quiet'],
    },
  },

  {
    type: 'eco_conscious_buyer',
    name: 'Aisha Patel',
    email: 'aisha.patel@greenliving.org',
    preferences: {
      minPrice: 800000,
      maxPrice: 2000000,
      preferredSuburbs: ['Lane Cove', 'Chatswood', 'Greenwich', 'Mosman'],
      propertyTypes: ['townhouse', 'house'],
      minBedrooms: 3,
      maxBedrooms: 4,
      transportProximityEnabled: true,
      transportProximityMax: 2.0,
      rentalYieldEnabled: false,
      capitalGrowthPotentialEnabled: true,
      capitalGrowthPotentialMin: 4.0,
      schoolProximityEnabled: false,
    },
    behaviorPattern: {
      explorationRate: 0.15,
      viewsPerSession: [4, 8],
      saveRate: 0.2,
      preferredPropertyTypes: ['townhouse', 'house'],
      focusAreas: ['green_spaces', 'walkability', 'sustainability'],
    },
  },

  {
    type: 'multi_city_investor',
    name: 'Global Ventures LLC',
    email: 'investor.global@example.com',
    preferences: {
      minPrice: 500000,
      maxPrice: 3000000,
      preferredSuburbs: ['Surry Hills', 'Parramatta', 'Mosman', 'Blacktown'],
      propertyTypes: ['apartment', 'house'],
      minBedrooms: 1,
      maxBedrooms: 3,
      rentalYieldEnabled: true,
      rentalYieldMin: 4.0,
      capitalGrowthPotentialEnabled: true,
      capitalGrowthPotentialMin: 6.0,
      transportProximityEnabled: true,
      transportProximityMax: 3.0,
    },
    behaviorPattern: {
      explorationRate: 0.15,
      viewsPerSession: [12, 25],
      saveRate: 0.12,
      preferredPropertyTypes: ['apartment', 'house'],
      focusAreas: ['yield', 'diversification', 'growth'],
    },
  },

  {
    type: 'luxury_downsizer',
    name: 'Evelyn Moore',
    email: 'evelyn.moore@premiumhomes.com',
    preferences: {
      minPrice: 1500000,
      maxPrice: 4000000,
      preferredSuburbs: ['Double Bay', 'Rose Bay', 'Vaucluse', 'Bellevue Hill'],
      propertyTypes: ['apartment', 'villa'],
      minBedrooms: 2,
      maxBedrooms: 3,
      transportProximityEnabled: true,
      transportProximityMax: 1.0,
      schoolProximityEnabled: false,
      rentalYieldEnabled: false,
      capitalGrowthPotentialEnabled: false,
    },
    behaviorPattern: {
      explorationRate: 0.1,
      viewsPerSession: [2, 5],
      saveRate: 0.35,
      preferredPropertyTypes: ['apartment', 'villa'],
      focusAreas: ['views', 'amenities', 'luxury'],
    },
  },
  {
    type: 'pet_owner',
    name: 'Jake & Bella Carter',
    email: 'jake.bella.carter@petfriendly.com',
    preferences: {
      minPrice: 600000,
      maxPrice: 1400000,
      preferredSuburbs: ['Ryde', 'Ashfield', 'Strathfield', 'Denistone'],
      propertyTypes: ['house', 'townhouse'],
      minBedrooms: 2,
      maxBedrooms: 4,
      transportProximityEnabled: true,
      transportProximityMax: 3.0,
      schoolProximityEnabled: false,
      rentalYieldEnabled: false,
      capitalGrowthPotentialEnabled: false,
    },
    behaviorPattern: {
      explorationRate: 0.15,
      viewsPerSession: [4, 10],
      saveRate: 0.18,
      preferredPropertyTypes: ['house', 'townhouse'],
      focusAreas: ['yard_space', 'pet_friendly', 'parks'],
    },
  },

  {
    type: 'artist',
    name: 'Maya Kapoor',
    email: 'maya.kapoor@creativehub.com',
    preferences: {
      minPrice: 300000,
      maxPrice: 800000,
      preferredSuburbs: ['Redfern', 'Newtown', 'Glebe', 'Chippendale'],
      propertyTypes: ['studio', 'apartment'],
      minBedrooms: 0,
      maxBedrooms: 1,
      transportProximityEnabled: true,
      transportProximityMax: 2.0,
      schoolProximityEnabled: false,
      rentalYieldEnabled: false,
      capitalGrowthPotentialEnabled: false,
    },
    behaviorPattern: {
      explorationRate: 0.3,
      viewsPerSession: [8, 15],
      saveRate: 0.08,
      preferredPropertyTypes: ['studio', 'apartment'],
      focusAreas: ['natural_light', 'open_plan', 'art_studio_space'],
    },
  },

  {
    type: 'tech_startup_founder',
    name: 'Carlos Rivera',
    email: 'carlos.rivera@innovate.io',
    preferences: {
      minPrice: 1000000,
      maxPrice: 3000000,
      preferredSuburbs: ['Surry Hills', 'Ultimo', 'CBD', 'Mascot'],
      propertyTypes: ['apartment', 'townhouse'],
      minBedrooms: 1,
      maxBedrooms: 3,
      transportProximityEnabled: true,
      transportProximityMax: 1.0,
      schoolProximityEnabled: false,
      rentalYieldEnabled: true,
      rentalYieldMin: 3.5,
      capitalGrowthPotentialEnabled: true,
      capitalGrowthPotentialMin: 5.0,
    },
    behaviorPattern: {
      explorationRate: 0.1,
      viewsPerSession: [5, 12],
      saveRate: 0.2,
      preferredPropertyTypes: ['apartment', 'townhouse'],
      focusAreas: ['coworking', 'fast_internet', 'city_views'],
    },
  },

  {
    type: 'international_buyer',
    name: 'Li Wei',
    email: 'li.wei@globalinvest.com',
    preferences: {
      minPrice: 800000,
      maxPrice: 2500000,
      preferredSuburbs: ['Double Bay', 'Mosman', 'Rose Bay', 'Neutral Bay'],
      propertyTypes: ['villa', 'house'],
      minBedrooms: 2,
      maxBedrooms: 5,
      transportProximityEnabled: false,
      schoolProximityEnabled: false,
      rentalYieldEnabled: true,
      rentalYieldMin: 4.0,
      capitalGrowthPotentialEnabled: true,
      capitalGrowthPotentialMin: 6.0,
    },
    behaviorPattern: {
      explorationRate: 0.25,
      viewsPerSession: [3, 8],
      saveRate: 0.12,
      preferredPropertyTypes: ['villa', 'house'],
      focusAreas: ['prestige', 'investment', 'privacy'],
    },
  },

  {
    type: 'empty_nester',
    name: 'Helen & George Miller',
    email: 'helen.george.miller@quietlife.com',
    preferences: {
      minPrice: 700000,
      maxPrice: 1600000,
      preferredSuburbs: ['Cronulla', 'Coogee', 'Manly', 'Palm Beach'],
      propertyTypes: ['apartment', 'villa'],
      minBedrooms: 2,
      maxBedrooms: 3,
      transportProximityEnabled: true,
      transportProximityMax: 2.5,
      schoolProximityEnabled: false,
      rentalYieldEnabled: false,
      capitalGrowthPotentialEnabled: false,
    },
    behaviorPattern: {
      explorationRate: 0.2,
      viewsPerSession: [2, 6],
      saveRate: 0.3,
      preferredPropertyTypes: ['apartment', 'villa'],
      focusAreas: ['beach_access', 'low_maintenance', 'community'],
    },
  },
];

function generateUserInteractions(userId, userPersona, properties) {
  // Because previous interactions are too locked with its personas, exploration rate adds noise to it and makes them choose outside prefs
  const interactions = [];
  const { behaviorPattern, preferences } = userPersona;
  const { explorationRate = 0.1 } = behaviorPattern;

  // Precompute pools
  const allPropIds = properties.map((p) => p.id);
  const relevantProps = properties
    .filter((property) => {
      if (preferences.preferredSuburbs && preferences.preferredSuburbs.length > 0) {
        if (
          !preferences.preferredSuburbs.some((suburb) =>
            property.suburb.toLowerCase().includes(suburb.toLowerCase())
          )
        ) {
          return false;
        }
      }

      // Check property type preference
      if (preferences.propertyTypes && preferences.propertyTypes.length > 0) {
        if (!preferences.propertyTypes.includes(property.propertyType)) {
          return false;
        }
      }

      // Check price range
      if (preferences.minPrice && property.price < preferences.minPrice) return false;
      if (preferences.maxPrice && property.price > preferences.maxPrice) return false;

      // Check bedroom requirements
      if (preferences.minBedrooms && property.bedrooms < preferences.minBedrooms) return false;
      if (preferences.maxBedrooms && property.bedrooms > preferences.maxBedrooms) return false;

      return true;
    })
    .map((p) => p.id);

  // VIEW interactions
  const [minV, maxV] = behaviorPattern.viewsPerSession;
  const numViews = faker.number.int({ min: minV, max: maxV });

  const viewed = new Set();
  for (let i = 0; i < numViews; i++) {
    const pool =
      Math.random() < explorationRate || relevantProps.length === 0 ? allPropIds : relevantProps;
    const pid = faker.helpers.arrayElement(pool);
    if (!viewed.has(pid)) {
      viewed.add(pid);
      interactions.push({ userId, propertyId: pid, interactionType: 'VIEW' });
    }
  }

  // SAVE interactions
  const numSaves = Math.floor(viewed.size * behaviorPattern.saveRate);
  const viewedArr = Array.from(viewed);
  for (let i = 0; i < numSaves; i++) {
    // pick from viewed but occasionally explore outside viewed too
    const savePool = Math.random() < explorationRate ? allPropIds : viewedArr;

    const pid = faker.helpers.arrayElement(savePool);
    interactions.push({ userId, propertyId: pid, interactionType: 'SAVE' });
  }

  // (OPTIONAL) replicate into savedProperty table, etc.
  return interactions;
}

function generateSearchQueries(userPersona) {
  const { type, preferences } = userPersona;
  const queries = [];

  const suburbQueries =
    preferences.preferredSuburbs
      ?.slice(0, 2)
      .map((suburb) => `${preferences.propertyTypes?.[0] || 'property'} in ${suburb}`) || [];

  const typeQueries = preferences.propertyTypes?.map((type) => `${type} for sale Sydney`) || [];

  const budgetQueries = [];
  if (preferences.maxPrice) {
    budgetQueries.push(`properties under ${Math.round(preferences.maxPrice / 1000)}k`);
  }

  const specificQueries = {
    young_professional: ['apartment near transport', 'modern studio CBD', 'trendy inner west'],
    young_family: ['family home with garden', 'house near schools', '3 bedroom house'],
    affluent_couple: ['luxury house harbour views', 'premium property', 'executive home'],
    first_home_buyer: ['affordable apartment', 'starter home', 'first home buyer property'],
    downsizer: ['low maintenance apartment', 'retirement friendly', 'luxury apartment'],
    investor: ['high yield property', 'investment opportunity', 'rental property'],
  };

  queries.push(...suburbQueries);
  queries.push(...typeQueries);
  queries.push(...budgetQueries);
  queries.push(...(specificQueries[type] || []));

  return queries.slice(0, 4); // Limit to 4 searches per user
}

function generateFilterInteractions(userId, userPersona) {
  const interactions = [];
  const { preferences } = userPersona;

  // Generate 2-3 filter interactions per user
  const filterSets = [
    {
      propertyType: preferences.propertyTypes?.[0],
      minPrice: preferences.minPrice,
      maxPrice: preferences.maxPrice,
    },
    {
      minBedrooms: preferences.minBedrooms,
      maxBedrooms: preferences.maxBedrooms,
      suburb: preferences.preferredSuburbs?.[0],
    },
    {
      features: ['parking', 'air_conditioning'],
      propertyType: preferences.propertyTypes?.[1] || preferences.propertyTypes?.[0],
    },
  ];

  for (const filters of filterSets.slice(0, 2)) {
    interactions.push({
      userId,
      propertyId: null,
      interactionType: 'FILTER',
      metadata: { filters },
    });
  }

  return interactions;
}

async function createUserWithPersona(persona) {
  const hashedPassword = await bcrypt.hash('password123', 10);

  return {
    email: persona.email,
    password: hashedPassword,
    name: persona.name,
    preferences: persona.preferences,
  };
}

module.exports = {
  userPersonas,
  generateUserInteractions,
  createUserWithPersona,
};
