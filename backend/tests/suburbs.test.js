const request = require('supertest');
const app = require('../src/app');
const { prisma } = require('../src/config/database');
const geocodingService = require('../src/utils/geocodingService');

// Mock geocodingService to avoid API calls
jest.mock('../src/utils/geocodingService');

describe('Suburbs API', () => {
  let suburb;

  // keep output quiet during tests
  let origLog, origWarn;
  beforeAll(() => {
    origLog = console.log;
    origWarn = console.warn;
    console.log = jest.fn();
    console.warn = jest.fn();
  });
  afterAll(() => {
    console.log = origLog;
    console.warn = origWarn;
  });

  beforeEach(async () => {
    await prisma.property.deleteMany();
    await prisma.suburb.deleteMany();

    suburb = await prisma.suburb.create({
      data: {
        name: 'Test Newtown',
        state: 'NSW',
        postcode: '2042',
        medianHousePrice: 1200000,
        medianUnitPrice: 800000,
        population: 15000,
        latitude: -33.898,
        longitude: 151.174,
      },
    });

    jest.spyOn(Math, 'random').mockReturnValue(0.5);
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    await prisma.property.deleteMany();
    await prisma.suburb.deleteMany();
  });

  // ---------- GET /api/suburbs/name/:name ----------
  test('GET /api/suburbs/name/:name returns 404 for non-existent suburb', async () => {
    const res = await request(app).get('/api/suburbs/name/NonExistentSuburb').expect(404);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Suburb not found');
  });

  test('GET /api/suburbs/name/:name returns suburb details', async () => {
    const res = await request(app).get(`/api/suburbs/name/${suburb.name}`).expect(200);
    expect(res.body).toHaveProperty('data.suburb');
    expect(res.body.data.suburb).toEqual(
      expect.objectContaining({
        name: 'Test Newtown',
        postcode: '2042',
        medianHousePrice: 1200000,
        medianUnitPrice: 800000,
      })
    );
  });

  // ---------- GET /api/suburbs/price-history/:name ----------
  test('GET /api/suburbs/price-history/:name (house) returns 60 months, deterministic', async () => {
    const res = await request(app).get(`/api/suburbs/price-history/${suburb.name}`).expect(200);

    expect(res.body).toHaveProperty('data.priceHistory');
    expect(res.body.data.suburb).toBe('Test Newtown');
    expect(res.body.data.propertyType).toBe('house');

    const hist = res.body.data.priceHistory;
    expect(Array.isArray(hist)).toBe(true);
    expect(hist.length).toBe(60); // 5 years * 12 months

    // basic shape
    expect(hist[0]).toEqual(
      expect.objectContaining({
        date: expect.any(String),
        price: expect.any(Number),
        formattedDate: expect.any(String),
      })
    );

    // dates should be chronological oldest -> newest
    const dates = hist.map(h => h.date);
    const sorted = [...dates].sort((a, b) => new Date(a) - new Date(b));
    expect(dates).toEqual(sorted);
  });

  test('GET /api/suburbs/price-history/:name?propertyType=unit returns 60 months', async () => {
    const res = await request(app)
      .get(`/api/suburbs/price-history/${suburb.name}`)
      .query({ propertyType: 'unit' })
      .expect(200);

    const hist = res.body.data.priceHistory;
    expect(res.body.data.propertyType).toBe('unit');
    expect(Array.isArray(hist)).toBe(true);
    expect(hist.length).toBe(60);
  });

  test('GET /api/suburbs/price-history/:name returns 404 for non-existent suburb', async () => {
    const res = await request(app)
      .get('/api/suburbs/price-history/NonExistentSuburb')
      .expect(404);

    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Suburb not found');
  });

  test('price-history returns [] when median price for requested type is missing', async () => {
    const s2 = await prisma.suburb.create({
      data: {
        name: 'NoUnitVille',
        state: 'NSW',
        postcode: '2000',
        medianHousePrice: 900000,
        medianUnitPrice: null, // missing unit median
        population: 10000,
        latitude: -33.87,
        longitude: 151.21,
      },
    });

    const res = await request(app)
      .get(`/api/suburbs/price-history/${s2.name}`)
      .query({ propertyType: 'unit' })
      .expect(200);

    expect(res.body.data.suburb).toBe('NoUnitVille');
    expect(res.body.data.propertyType).toBe('unit');
    expect(res.body.data.priceHistory).toEqual([]);
  });

  test('price-history returns [] when house median price is missing', async () => {
    const s3 = await prisma.suburb.create({
      data: {
        name: 'NoHouseVille',
        state: 'NSW',
        postcode: '2001',
        medianHousePrice: null, // missing house median
        medianUnitPrice: 600000,
        population: 8000,
        latitude: -33.88,
        longitude: 151.20,
      },
    });

    const res = await request(app)
      .get(`/api/suburbs/price-history/${s3.name}`)
      .query({ propertyType: 'house' })
      .expect(200);

    expect(res.body.data.suburb).toBe('NoHouseVille');
    expect(res.body.data.propertyType).toBe('house');
    expect(res.body.data.priceHistory).toEqual([]);
  });

  // ---------- GET /api/suburbs/:name/nearby-facilities ----------
  test('GET /api/suburbs/:name/nearby-facilities returns facilities successfully', async () => {
    // Mock geocodingService response
    const mockFacilitiesResponse = {
      facilities: [
        { name: 'Test Primary School', distance: '0.3 km', rating: 4.5 },
        { name: 'Another School', distance: '0.5 km', rating: 4.2 },
        { name: 'Third School', distance: '0.8 km', rating: 4.8 },
        { name: 'Westfield Shopping Centre', distance: '1.2 km', rating: 4.3 }
      ],
      publicTransports: [
        { name: 'Central Train Station', distance: '0.6 km', rating: 4.0 }
      ]
    };
    
    geocodingService.findAllNearbyFacilities.mockResolvedValue(mockFacilitiesResponse);

    const res = await request(app)
      .get(`/api/suburbs/${suburb.name}/nearby-facilities`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.suburb).toBe('Test Newtown');
    expect(res.body.data.schools).toHaveLength(3);
    expect(res.body.data.facilitiesAndSchools).toHaveLength(5); // 3 schools + 1 train + 1 shopping
    expect(res.body.data.coordinates).toEqual({
      latitude: -33.898,
      longitude: 151.174
    });

    expect(geocodingService.findAllNearbyFacilities).toHaveBeenCalledWith(-33.898, 151.174);
  });

  test('GET /api/suburbs/:name/nearby-facilities returns 404 for non-existent suburb', async () => {
    const res = await request(app)
      .get('/api/suburbs/NonExistentSuburb/nearby-facilities')
      .expect(404);

    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Suburb not found');
  });

  test('GET /api/suburbs/:name/nearby-facilities returns 400 when coordinates not available', async () => {
    const originalFindUnique = prisma.suburb.findUnique;
    prisma.suburb.findUnique = jest.fn().mockResolvedValue({
      name: 'NoCoords Suburb',
      state: 'NSW',
      postcode: '2003',
      medianHousePrice: 800000,
      medianUnitPrice: 500000,
      population: 12000,
      latitude: null, // missing coordinates
      longitude: null,
    });

    const res = await request(app)
      .get('/api/suburbs/NoCoords Suburb/nearby-facilities')
      .expect(400);

    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Suburb coordinates not available');
    
    prisma.suburb.findUnique = originalFindUnique;
  });

  test('GET /api/suburbs/:name/nearby-facilities handles partial coordinates', async () => {
    const originalFindUnique = prisma.suburb.findUnique;
    prisma.suburb.findUnique = jest.fn().mockResolvedValue({
      name: 'Partial Coords',
      state: 'NSW',
      postcode: '2004',
      medianHousePrice: 700000,
      medianUnitPrice: 450000,
      population: 10000,
      latitude: -33.898,
      longitude: null, // missing longitude
    });

    const res = await request(app)
      .get('/api/suburbs/Partial Coords/nearby-facilities')
      .expect(400);

    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Suburb coordinates not available');
    
    prisma.suburb.findUnique = originalFindUnique;
  });

  test('GET /api/suburbs/:name/nearby-facilities handles facilities with no schools', async () => {
    const mockNoSchoolsResponse = {
      facilities: [
        { name: 'Shopping Centre', distance: '1.2 km', rating: 4.3 },
        { name: 'Hospital', distance: '2.0 km', rating: 4.1 }
      ],
      publicTransports: [
        { name: 'Bus Stop', distance: '0.2 km', rating: 3.5 }
      ]
    };
    
    geocodingService.findAllNearbyFacilities.mockResolvedValue(mockNoSchoolsResponse);

    const res = await request(app)
      .get(`/api/suburbs/${suburb.name}/nearby-facilities`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.schools).toHaveLength(0);
    expect(res.body.data.facilitiesAndSchools).toHaveLength(1);
  });

  test('GET /api/suburbs/:name/nearby-facilities handles facilities with shopping center variations', async () => {
    const mockShoppingResponse = {
      facilities: [
        { name: 'Local Primary School', distance: '0.4 km', rating: 4.6 },
        { name: 'Town Center', distance: '1.0 km', rating: 4.2 }
      ],
      publicTransports: [
        { name: 'Metro Train Station', distance: '0.8 km', rating: 4.4 }
      ]
    };
    
    geocodingService.findAllNearbyFacilities.mockResolvedValue(mockShoppingResponse);

    const res = await request(app)
      .get(`/api/suburbs/${suburb.name}/nearby-facilities`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.schools).toHaveLength(1);
    expect(res.body.data.facilitiesAndSchools).toHaveLength(3); // 1 school + 1 train + 1 shopping
  });

  test('GET /api/suburbs/:name/nearby-facilities filters train stations correctly', async () => {
    const mockTransportResponse = {
      facilities: [
        { name: 'Test School', distance: '0.3 km', rating: 4.5 }
      ],
      publicTransports: [
        { name: 'Bus Station', distance: '0.2 km', rating: 3.8 },
        { name: 'Railway Train Station', distance: '0.8 km', rating: 4.2 },
        { name: 'Light Rail Station', distance: '1.0 km', rating: 4.0 }
      ]
    };
    
    geocodingService.findAllNearbyFacilities.mockResolvedValue(mockTransportResponse);

    const res = await request(app)
      .get(`/api/suburbs/${suburb.name}/nearby-facilities`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.facilitiesAndSchools).toHaveLength(2); // 1 school + 1 train
    
    const trainStation = res.body.data.facilitiesAndSchools.find(f => f.name.includes('Train'));
    expect(trainStation).toBeTruthy();
    expect(trainStation.name).toBe('Railway Train Station');
  });
});
