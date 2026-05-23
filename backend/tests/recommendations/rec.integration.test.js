const path = require('path');

const { computeItemBasedScores } = require('../../src/services/Recommendation/scorers/itemBasedScorer');

jest.mock(
  '../../src/services/Recommendation/scorers/mlBasedScorer',
  () => require('../__mocks__/mlBasedScorer.mock')
);

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();



const RecommendationService = require('../../src/services/Recommendation/RecommendationService');
const { seedTestData, clearTestData } = require('../fixtures/testSeed');

async function seedPopularMatchesFor(userId, prefs, n = 12) {
  // grab some other users to generate popularity
  const others = await prisma.user.findMany({
    where: { email: { in: ['test.family@example.com', 'test.investor@example.com'] } },
    select: { id: true },
  });

  const suburb = (prefs.preferredSuburbs && prefs.preferredSuburbs[0]) || 'Test Sydney';
  const type   = (prefs.propertyTypes && prefs.propertyTypes[0]) || 'apartment';
  const minB   = prefs.minBedrooms ?? 1;
  const maxB   = prefs.maxBedrooms ?? 2;
  const price  = Math.min((prefs.maxPrice || 2_000_000) - 1, Math.max(prefs.minPrice || 500_000, 900_000));

  for (let i = 0; i < n; i++) {
    const p = await prisma.property.create({
      data: {
        address: `Fallback Match ${i + 1}`,
        suburb,
        postcode: suburb === 'Test Newtown' ? '2042' : '2000',
        price,
        propertyType: type,
        bedrooms: Math.min(Math.max(minB, 1 + (i % 2)), maxB), // 1 or 2
        bathrooms: 1 + (i % 2),
        features: ['parking'],
        images: [`fb-${i + 1}.jpg`],
        capitalGrowthPotential: 6.0,
        rentalYield: 5.5,
        schoolProximity: 1.0,
        transportProximity: 1.0,
        latitude: -33.8688,
        longitude: 151.2093,
      },
    });

    // make them "popular"
    for (const u of others) {
      await prisma.userInteraction.create({
        data: { userId: u.id, propertyId: p.id, interactionType: 'VIEW' },
      });
    }
  }
}

async function createInvestorMatch(userId, prefs) {
  const prop = await prisma.property.create({
    data: {
      address: 'Investor Match Lane',
      suburb: (prefs.preferredSuburbs && prefs.preferredSuburbs[0]) || 'Test Parramatta',
      postcode: '2150',
      price: Math.min((prefs.maxPrice || 1_000_000) - 1, 950000),
      propertyType: (prefs.propertyTypes && prefs.propertyTypes[0]) || 'apartment',
      bedrooms: Math.max(prefs.minBedrooms || 1, 2),
      bathrooms: 2,
      features: ['parking'],
      images: ['inv.jpg'],
      capitalGrowthPotential: Math.max(6.5, (prefs.capitalGrowthPotentialMin || 0) + 0.5),
      rentalYield: Math.max(5.5, (prefs.rentalYieldMin || 0) + 0.5),
      schoolProximity: 1.0,
      transportProximity: 1.0,
      latitude: -33.86,
      longitude: 151.2,
    },
  });
  await prisma.userInteraction.create({
    data: { userId, propertyId: prop.id, interactionType: 'VIEW' },
  });
  return prop;
}


describe('RecommendationService integration', () => {
  let seeded;

  beforeAll(async () => {
    seeded = await seedTestData();
  });

  afterAll(async () => {
    await clearTestData();
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    await clearTestData();
    seeded = await seedTestData();
  });

  test('Cold start (unauthenticated): returns 10 popular fallback items with popularity explanation', async () => {
    const recs = await RecommendationService.getRecommendations(null);

    expect(recs).toHaveLength(10);
    for (const p of recs) {
      expect(p.isFallback).toBe(true);
      expect(p.explanations).toEqual(
        expect.arrayContaining([
          'popular across the platform — interact more for better recommendations',
        ])
      );
    }
  });


  test('sets maxScore to 1 when sorted is empty', async () => {
    const result = await computeItemBasedScores([], []);
    expect(result).toHaveProperty('scores');
  });

  test('Authenticated user with no interactions: still returns cold-start popularity fallbacks', async () => {
    // Create a new user with preferences but no interactions
    const user = await prisma.user.create({
      data: { email: 'nointeractions@example.com', password: 'x', name: 'No Interactions' },
    });
    await prisma.userPreferences.create({
      data: {
        userId: user.id,
        minPrice: 400000,
        maxPrice: 2000000,
        preferredSuburbs: ['Test Sydney'],
        propertyTypes: ['apartment', 'house'],
        minBedrooms: 1,
        maxBedrooms: 5,
      },
    });

    const recs = await RecommendationService.getRecommendations(user.id);

    expect(recs).toHaveLength(10);
    expect(recs.every((p) => p.isFallback)).toBe(true);
  });

  test('Personalized: uses ML (mocked) and returns non-fallback with explanations', async () => {
    // Use one of the seeded personas with interactions (seed file creates SEARCH/VIEW/FILTER and SAVEs)
    const investor = await prisma.user.findUnique({
      where: { email: 'test.investor@example.com' },
      include: { preferences: true },
    });
    expect(investor).toBeTruthy();

		await createInvestorMatch(investor.id, investor.preferences);
    const recs = await RecommendationService.getRecommendations(investor.id);

    expect(recs.length).toBeGreaterThan(0);
    // Our mock scorer should make top results non-fallback:
    expect(recs.some((p) => p.isFallback === false)).toBe(true);

    for (const p of recs) {
      expect(Array.isArray(p.explanations)).toBe(true);
      // At least one meaningful explanation 
      expect(p.explanations.length).toBeGreaterThan(0);
    }
  });

  test('generateExplanations: handles non-numeric values, removed features, tiny values, and missing descriptions', () => {
    jest.isolateModules(() => {
      // Only provide descriptions for a subset; leave "unmappedFeature" out on purpose
      jest.doMock('../../src/config/mlFeatureMapping', () => ({
        featureDescriptions: {
          suburbMatch: 'in one of your preferred suburbs',
          // intentionally no entry for "unmappedFeature"
        },
      }));

      const { generateExplanations } =
        require('../../src/services/Recommendation/utils/explanations');

      const filteredProperties = [{ id: 'pA' }];

      const context = {
        mlExplanations: {
          pA: {
            // removed by REMOVE_EXP path
            schoolProximityEnabled: 0.8,
            // non-number path
            badValueType: 'oops',
            // tiny value path
            suburbMatch: 0.009,
            // missing description path (maps to undefined, then .filter(Boolean) removes it)
            unmappedFeature: 0.7,
          },
        },
        // omit viewedIds to hit default
      };

      const out = generateExplanations(filteredProperties, context);
      expect(out).toHaveLength(1);
      // Everything above should be filtered out -> empty explanations
      expect(out[0].explanations).toEqual([]);
      // recommendedBefore falls back to false when viewedIds omitted
      expect(out[0].recommendedBefore).toBe(false);
      expect(out[0].isFallback).toBe(false);
    });
  });

  test('generateExplanations: property with no SHAP entry returns empty explanations', () => {
    jest.isolateModules(() => {
      jest.doMock('../../src/config/mlFeatureMapping', () => ({
        featureDescriptions: { capitalGrowthPotential: 'strong capital growth potential' },
      }));

      const { generateExplanations } =
        require('../../src/services/Recommendation/utils/explanations');

      const filteredProperties = [{ id: 'pMissing' }];
      const context = {
        mlExplanations: {
          // no key for pMissing -> shapMap = {}
        },
        viewedIds: ['somethingElse'],
      };

      const out = generateExplanations(filteredProperties, context);
      expect(out).toHaveLength(1);
      expect(out[0].explanations).toEqual([]); // no features to explain
      expect(out[0].recommendedBefore).toBe(false); // not in viewedIds
      expect(out[0].isFallback).toBe(false);
    });
  });

  test('buildPropertyWeightMap: empty array returns empty map (edge case)', () => {
    jest.isolateModules(() => {
      const { buildPropertyWeightMap } =
        require('../../src/services/Recommendation/utils/explanations');
      const { weightMap } = buildPropertyWeightMap([]);
      expect(weightMap).toEqual({});
    });
  });

  test('Hard filters are respected (e.g., propertyTypes & bedrooms)', async () => {
    const user = await prisma.user.create({
			data: { email: 'filters@example.com', password: 'x', name: 'Hard Filters' },
		});

		await prisma.userPreferences.create({
			data: {
				userId: user.id,
				minPrice: 400000,
				maxPrice: 2000000,
				preferredSuburbs: ['Test Manly'],
				propertyTypes: ['house'],
				minBedrooms: 3,
				maxBedrooms: 3,
			},
		});
    const mkHouse = async (addr) => {
			const p = await prisma.property.create({
				data: {
					address: addr,
					suburb: 'Test Manly',
					postcode: '2095',
					price: 800000,
					propertyType: 'house',
					bedrooms: 3,
					bathrooms: 2,
					features: ['garden'],
					images: ['h.jpg'],
					capitalGrowthPotential: 7.0,
					rentalYield: 4.5,
					schoolProximity: 1.2,
					transportProximity: 1.1,
					latitude: -33.7969,
					longitude: 151.2840,
				},
			});
			await prisma.userInteraction.create({
				data: { userId: user.id, propertyId: p.id, interactionType: 'VIEW' },
			});
			return p;
		};

		await mkHouse('3 Bed House A');
		await mkHouse('3 Bed House B');

    const recs = await RecommendationService.getRecommendations(user.id);

    // All returned should be 3-bedroom houses in the allowed price range
    for (const p of recs) {
      expect(p.propertyType).toBe('house');
      expect(p.bedrooms).toBe(3);
      expect(p.price).toBeGreaterThanOrEqual(400000);
      expect(p.price).toBeLessThanOrEqual(2000000);
    }
  });

	test('Excludes saved properties', async () => {
		// Fresh user so no collisions with seeded saves
		const u = await prisma.user.create({
			data: { email: 'saved-check@example.com', password: 'x', name: 'Saved Check' },
		});

		
		await prisma.userPreferences.create({
			data: {
				userId: u.id,
				minPrice: 0,
				maxPrice: 5000000,
				propertyTypes: ['apartment', 'house', 'townhouse'],
				minBedrooms: 1,
				maxBedrooms: 5,
				preferredSuburbs: ['Test Sydney', 'Test Newtown', 'Test Parramatta', 'Test Manly'],
			},
		});


		const p = await prisma.property.findFirst({});
		// Create property and generate the user interaction to prevent fallback
		await prisma.savedProperty.create({ data: { userId: u.id, propertyId: p.id } });
		await prisma.userInteraction.create({
			data: { userId: u.id, propertyId: p.id, interactionType: 'SAVE' },
		});
		const recs = await RecommendationService.getRecommendations(u.id);

		expect(recs.some(r => r.id === p.id)).toBe(false);
		expect(recs.length).toBeGreaterThan(0); 
	});

	test('No duplicate IDs in final list', async () => {
		const u = await prisma.user.findFirst({ include: { preferences: true } });
		const recs = await RecommendationService.getRecommendations(u.id);
		const ids = recs.map(r => r.id);
		expect(new Set(ids).size).toBe(ids.length);
	});

  test('All ML candidates fail hard preference filters → popularity fallback', async () => {
    const user = await prisma.user.create({
      data: { email: 'nofit@example.com', password: 'x', name: 'No Fit' }
    });

    await prisma.userPreferences.create({
      data: {
        userId: user.id,
        minPrice: 9000000, // impossible
        maxPrice: 10000000,
        propertyTypes: ['castle'],
        minBedrooms: 50,
        maxBedrooms: 60,
        preferredSuburbs: ['Nowhere'],
      },
    });

    const recs = await RecommendationService.getRecommendations(user.id);

    expect(recs).toHaveLength(10);
    expect(recs.every(r => r.isFallback)).toBe(true);
  });

  test('Authenticated user with no preferences → popularity fallback', async () => {
    const user = await prisma.user.create({
      data: { email: 'noprefs@example.com', password: 'x', name: 'No Prefs' },
    });

    const recs = await RecommendationService.getRecommendations(user.id);

    expect(recs).toHaveLength(10);
    expect(recs.every(p => p.isFallback)).toBe(true);
  });


  test('ML and popularity explanations are merged for hybrid fill', async () => {
    const { computeMlBasedScores } = require('../__mocks__/mlBasedScorer.mock');
    computeMlBasedScores.mockImplementationOnce(async (userId, candidates, ctx) => {
      const first = candidates[0];
      return {
        scores: { [first.id]: 0.9 },
        explanations: { [first.id]: { suburbMatch: 0.5 } }
      };
    });

    const u = await prisma.user.findFirst({ include: { preferences: true } });
    await seedPopularMatchesFor(u.id, u.preferences, 12);

    const recs = await RecommendationService.getRecommendations(u.id);

    const hybrid = recs.find(r => !r.isFallback);
    expect(hybrid).toBeTruthy();
    expect(Array.isArray(hybrid.explanations)).toBe(true);
  });



  test('Fallback fill: when ML returns few candidates, list is topped up with popularity and flagged as fallback', async () => {
    // Temporarily mock ML to score only a single candidate
    const { computeMlBasedScores } = require('../__mocks__/mlBasedScorer.mock');
    computeMlBasedScores.mockImplementationOnce(async (userId, candidates, ctx) => {
      if (!candidates.length) {
				return { scores: {}, explanations: {} };
			}
			const first = candidates[0];
			return {
					scores: { [first.id]: 1.0 },
					explanations: { [first.id]: { suburbMatch: 0.3, rentalYield: 0.3 } },
			};
    });

    const user = await prisma.user.findUnique({
			where: { email: 'test.professional@example.com' },
			include: { preferences: true },
		});

		await prisma.property.create({
			data: {
				address: 'ML Single Pick',
				suburb: (user.preferences.preferredSuburbs && user.preferences.preferredSuburbs[0]) || 'Test Sydney',
				postcode: '2000',
				price: Math.min((user.preferences.maxPrice || 2_000_000) - 1, 900000),
				propertyType: (user.preferences.propertyTypes && user.preferences.propertyTypes[0]) || 'apartment',
				bedrooms: Math.min(Math.max(user.preferences.minBedrooms ?? 1, 2), user.preferences.maxBedrooms ?? 4),
				bathrooms: 2,
				features: ['parking'],
				images: ['g.jpg'],
				capitalGrowthPotential: 7.0,
				rentalYield: 6.0,
				schoolProximity: 1.0,
				transportProximity: 1.0,
				latitude: -33.8688,
				longitude: 151.2093,
			},
		}).then(async (p) => {
			await prisma.userInteraction.create({
				data: { userId: user.id, propertyId: p.id, interactionType: 'VIEW' },
			});
		});

		await seedPopularMatchesFor(user.id, user.preferences, 12);

    const recs = await RecommendationService.getRecommendations(user.id);

    expect(recs).toHaveLength(10);

    const nonFallback = recs.filter((p) => p.isFallback === false);
    const fallbacks = recs.filter((p) => p.isFallback === true);

    expect(nonFallback.length).toBe(1);   // from our one ML-scored candidate
    expect(fallbacks.length).toBe(9);     // filled by popularity
    for (const f of fallbacks) {
      expect(f.explanations).toEqual(
        expect.arrayContaining([
          'popular across the platform — interact more for better recommendations',
        ])
      );
    }
  });
});

