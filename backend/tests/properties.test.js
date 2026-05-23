// tests/properties.test.js
const request = require('supertest');
const app = require('../src/app');
const { prisma } = require('../src/config/database');
const testHelpers = require('./helpers/testHelpers');

// --- Mocks for map + geocoding utilities ---
jest.mock('../src/utils/mapUtils', () => ({
  generatePropertyMapURL: jest.fn().mockResolvedValue('mock://map'),
}));

jest.mock('../src/utils/geocodingService', () => ({
  geocodeAddress: jest.fn().mockResolvedValue({
    latitude: -33.9173,
    longitude: 151.2313,
  }),
  findAllNearbyFacilities: jest.fn().mockResolvedValue({
    facilities: [{ id: 's1', name: 'Test School', type: 'school', distance: 250 }],
    publicTransports: [{ id: 't1', name: 'Bus Stop A', type: 'bus', distance: 120 }],
  }),
}));

const { generatePropertyMapURL } = require('../src/utils/mapUtils');
const geocodingService = require('../src/utils/geocodingService');

describe('Properties API', () => {
  let token, user;

  // Quiet logs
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
    // Clean tables that this suite writes to
    await prisma.savedProperty.deleteMany();
    await prisma.userInteraction.deleteMany();
    await prisma.property.deleteMany();
    await prisma.suburb.deleteMany();
    await prisma.user.deleteMany();

    const auth = await testHelpers.createAuthenticatedUser({ email: 'props@test.com' });
    token = auth.token;
    user = auth.user;

    // Seed a couple of properties (with suburbs) for list/details tests
    await testHelpers.createPropertyWithSuburb({
      address: '1 Alpha St',
      suburb: 'Test Newtown',
      postcode: '2042',
      price: 800000,
      propertyType: 'apartment',
      bedrooms: 2,
      bathrooms: 1,
      latitude: null,  // ensure geocoding path can be hit later
      longitude: null,
    });
    await testHelpers.createPropertyWithSuburb({
      address: '2 Beta Rd',
      suburb: 'Testville',
      postcode: '2000',
      price: 1200000,
      propertyType: 'house',
      bedrooms: 4,
      bathrooms: 2,
      latitude: -33.87,
      longitude: 151.21,
    });
  });

  // ------------- GET /api/properties -------------
  test('GET /api/properties returns paginated list with map urls and respects filters', async () => {
    const res = await request(app)
      .get('/api/properties')
      .query({
        page: 1,
        limit: 5,
        suburb: 'Test',         // matches both seeded suburbs
        minPrice: 600000,
        maxPrice: 1500000,
        propertyType: 'a',      // substring match (insensitive)
        minBedrooms: 1,
        maxBedrooms: 4,
      })
      .expect(200);

    expect(res.body).toHaveProperty('data.properties');
    const list = res.body.data.properties;
    expect(Array.isArray(list)).toBe(true);
    expect(list.length).toBeGreaterThan(0);

    // map URL injected by our mock
    list.forEach(p => {
      expect(p).toHaveProperty('mapEmbedUrl', 'mock://map');
    });

    expect(generatePropertyMapURL).toHaveBeenCalled();
    expect(res.body.data).toHaveProperty('pagination.total');
  });

  // ------------- GET /api/properties/:id -------------
  test('GET /api/properties/:id returns a property with mapEmbedUrl', async () => {
    const one = await prisma.property.findFirst();
    const res = await request(app).get(`/api/properties/${one.id}`).expect(200);

    const prop = res.body.data.property;
    expect(prop).toEqual(
      expect.objectContaining({
        id: one.id,
        address: expect.any(String),
        suburb: expect.any(String),
        mapEmbedUrl: 'mock://map',
      })
    );
  });

  test('GET /api/properties/:id 404 for unknown id', async () => {
    await request(app).get('/api/properties/does-not-exist').expect(404);
  });

  // ------------- POST /api/properties -------------
  test('POST /api/properties creates a property (auth)', async () => {
    const payload = {
      address: '3 Gamma Ave',
      suburb: 'Test Bay',
      postcode: '2010',
      price: 950000,
      propertyType: 'townhouse',
      bedrooms: 3,
      bathrooms: 2,
      description: 'Nice and bright',
      features: ['balcony', 'garage'],
      images: ['http://img/1.jpg'],
    };

    const res = await request(app)
      .post('/api/properties')
      .set('Authorization', `Bearer ${token}`)
      .send(payload)
      .expect(201);

    const { property } = res.body.data;
    expect(property).toEqual(
      expect.objectContaining({
        address: '3 Gamma Ave',
        suburb: 'Test Bay',
        postcode: '2010',
        price: 950000,
        propertyType: 'townhouse',
        bedrooms: 3,
        bathrooms: 2,
      })
    );

    const db = await prisma.property.findUnique({ where: { id: property.id } });
    expect(db).not.toBeNull();
  });

  test('POST /api/properties 400 on missing/invalid fields', async () => {
    // Missing required fields
    await request(app)
      .post('/api/properties')
      .set('Authorization', `Bearer ${token}`)
      .send({ address: 'x' })
      .expect(400);

    // Invalid types
    await request(app)
      .post('/api/properties')
      .set('Authorization', `Bearer ${token}`)
      .send({
        address: '4 Delta St',
        suburb: 'X',
        postcode: '2000',
        price: -10,
        propertyType: 'house',
        bedrooms: 2,
        bathrooms: 1,
        features: 'not-an-array',
        images: [],
      })
      .expect(400);
  });

  test('POST /api/properties requires auth', async () => {
    await request(app)
      .post('/api/properties')
      .send({
        address: '4 Delta St',
        suburb: 'X',
        postcode: '2000',
        price: 10,
        propertyType: 'house',
        bedrooms: 2,
        bathrooms: 1,
      })
      .expect(401);
  });

  // ------------- PUT /api/properties/:id -------------
  test('PUT /api/properties/:id updates allowed fields (auth)', async () => {
    const one = await prisma.property.findFirst();
    const res = await request(app)
      .put(`/api/properties/${one.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        price: one.price + 1000,
        bedrooms: 5,
        description: 'Updated desc',
        features: ['aircon'],
      })
      .expect(200);

    const updated = res.body.data.property;
    expect(updated.price).toBe(one.price + 1000);
    expect(updated.bedrooms).toBe(5);
    expect(updated.description).toBe('Updated desc');
    expect(updated.features).toEqual(['aircon']);
  });

  test('PUT /api/properties/:id 400 on invalid values; 404 on unknown', async () => {
    await request(app)
      .put('/api/properties/unknown-id')
      .set('Authorization', `Bearer ${token}`)
      .send({ price: 100 })
      .expect(404);

    const one = await prisma.property.findFirst();
    await request(app)
      .put(`/api/properties/${one.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ price: 0 })
      .expect(400);

    await request(app)
      .put(`/api/properties/${one.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ features: 'not-array' })
      .expect(400);
  });

  test('PUT /api/properties/:id requires auth', async () => {
    const one = await prisma.property.findFirst();
    await request(app).put(`/api/properties/${one.id}`).send({ price: 123 }).expect(401);
  });

  // ------------- DELETE /api/properties/:id -------------
  test('DELETE /api/properties/:id deletes property (auth)', async () => {
    const created = await testHelpers.createPropertyWithSuburb({ address: 'To Delete', suburb: 'Temp', postcode: '2001', price: 500000, propertyType: 'unit', bedrooms: 1, bathrooms: 1 });
    const id = created.property.id;

    await request(app)
      .delete(`/api/properties/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    const gone = await prisma.property.findUnique({ where: { id } });
    expect(gone).toBeNull();
  });

  test('DELETE /api/properties/:id 404 on unknown; requires auth', async () => {
    await request(app)
      .delete('/api/properties/unknown-id')
      .set('Authorization', `Bearer ${token}`)
      .expect(404);

    const one = await prisma.property.findFirst();
    await request(app).delete(`/api/properties/${one.id}`).expect(401);
  });

  // ------------- GET /api/properties/:id/nearby-facilities -------------
  test('GET /api/properties/:id/nearby-facilities returns facilities and transport (with geocoding fallback)', async () => {
    // Use the record that had null lat/lng to trigger geocoding path
    const needsGeo = await prisma.property.findFirst({ where: { latitude: null } });
    const res = await request(app)
      .get(`/api/properties/${needsGeo.id}/nearby-facilities`)
      .expect(200);

    expect(geocodingService.geocodeAddress).toHaveBeenCalled();
    expect(geocodingService.findAllNearbyFacilities).toHaveBeenCalled();

    const { facilities, publicTransports, debug } = res.body.data;
    expect(Array.isArray(facilities)).toBe(true);
    expect(Array.isArray(publicTransports)).toBe(true);
    expect(debug.searchPerformed).toBe(true);

    // Confirm property got updated with coordinates
    const refreshed = await prisma.property.findUnique({ where: { id: needsGeo.id } });
    expect(refreshed.latitude).not.toBeNull();
    expect(refreshed.longitude).not.toBeNull();
  });

  test('GET /api/properties/:id/nearby-facilities 404 for unknown id', async () => {
    await request(app).get('/api/properties/nope/nearby-facilities').expect(404);
  });
});
