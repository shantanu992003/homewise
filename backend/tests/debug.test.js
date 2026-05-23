// tests/debug.test.js
const request = require('supertest');
const app = require('../src/app');

describe('Debug API', () => {
  beforeEach(async () => {
    // Clean database before each test
    await global.testUtils.cleanDatabase();
  });

  // ---------- GET /api/debug/db-test ----------
  test('GET /api/debug/db-test returns success when database connection works', async () => {
    const res = await request(app)
      .get('/api/debug/db-test')
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe('Database connection successful');
  });

  // ---------- GET /api/debug/models-test ----------
  test('GET /api/debug/models-test returns user and property counts', async () => {
    // Create test data
    const user = await global.testUtils.createTestUser();
    const property = await global.testUtils.createTestProperty();

    const res = await request(app)
      .get('/api/debug/models-test')
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe('Database models accessible');
    expect(res.body.data).toEqual(
      expect.objectContaining({
        users: expect.any(Number),
        properties: expect.any(Number),
      })
    );
    expect(res.body.data.users).toBeGreaterThanOrEqual(1);
    expect(res.body.data.properties).toBeGreaterThanOrEqual(1);
  });

  // ---------- GET /api/debug/google-maps-config ----------
  test('GET /api/debug/google-maps-config returns API key when configured', async () => {
    const res = await request(app)
      .get('/api/debug/google-maps-config')
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe('Google Maps configuration retrieved');
    expect(res.body.data).toHaveProperty('apiKey');
    expect(typeof res.body.data.apiKey).toBe('string');
  });

  test('GET /api/debug/google-maps-config returns error when API key not configured', async () => {
    // Temporarily remove API key
    const originalApiKey = process.env.GOOGLE_MAPS_API_KEY;
    delete process.env.GOOGLE_MAPS_API_KEY;

    const res = await request(app)
      .get('/api/debug/google-maps-config')
      .expect(500);

    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Google Maps API key not configured');

    // Restore API key
    process.env.GOOGLE_MAPS_API_KEY = originalApiKey;
  });

  // ---------- POST /api/debug/geocode ----------
  test('POST /api/debug/geocode successfully geocodes valid address', async () => {
    const payload = {
      address: '123 George Street',
      suburb: 'Sydney',
      postcode: '2000'
    };

    const res = await request(app)
      .post('/api/debug/geocode')
      .send(payload)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe('Address geocoded successfully');
    expect(res.body.data).toEqual(
      expect.objectContaining({
        latitude: expect.any(Number),
        longitude: expect.any(Number),
        formattedAddress: expect.any(String),
      })
    );
  });

  test('POST /api/debug/geocode returns 400 when address is missing', async () => {
    const payload = {
      suburb: 'Sydney',
      postcode: '2000'
    };

    const res = await request(app)
      .post('/api/debug/geocode')
      .send(payload)
      .expect(400);

    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Address and suburb are required and must be strings');
  });

  test('POST /api/debug/geocode returns 400 when suburb is missing', async () => {
    const payload = {
      address: '123 George Street',
      postcode: '2000'
    };

    const res = await request(app)
      .post('/api/debug/geocode')
      .send(payload)
      .expect(400);

    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Address and suburb are required and must be strings');
  });

  test('POST /api/debug/geocode returns 400 when address is not a string', async () => {
    const payload = {
      address: 123,
      suburb: 'Sydney',
      postcode: '2000'
    };

    const res = await request(app)
      .post('/api/debug/geocode')
      .send(payload)
      .expect(400);

    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Address and suburb are required and must be strings');
  });

  test('POST /api/debug/geocode returns 400 when suburb is not a string', async () => {
    const payload = {
      address: '123 George Street',
      suburb: 123,
      postcode: '2000'
    };

    const res = await request(app)
      .post('/api/debug/geocode')
      .send(payload)
      .expect(400);

    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Address and suburb are required and must be strings');
  });

  test('POST /api/debug/geocode returns 400 when address is empty string', async () => {
    const payload = {
      address: '   ',
      suburb: 'Sydney',
      postcode: '2000'
    };

    const res = await request(app)
      .post('/api/debug/geocode')
      .send(payload)
      .expect(400);

    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Address and suburb cannot be empty');
  });

  test('POST /api/debug/geocode returns 400 when suburb is empty string', async () => {
    const payload = {
      address: '123 George Street',
      suburb: '   ',
      postcode: '2000'
    };

    const res = await request(app)
      .post('/api/debug/geocode')
      .send(payload)
      .expect(400);

    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Address and suburb cannot be empty');
  });

  test('POST /api/debug/geocode handles geocoding service failure', async () => {
    const payload = {
      address: 'NonexistentAddress12345',
      suburb: 'NonexistentSuburb12345',
      postcode: '0000'
    };

    // This should either return 200 with results or 400 if geocoding fails
    const res = await request(app)
      .post('/api/debug/geocode')
      .send(payload);

    expect([200, 400]).toContain(res.status);
    if (res.status === 400) {
      expect(res.body.success).toBe(false);
      expect(res.body.message).toBe('Could not geocode the provided address');
    } else {
      expect(res.body.success).toBe(true);
    }
  });
});