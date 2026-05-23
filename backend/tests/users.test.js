const request = require('supertest');
const app = require('../src/app');
const testHelpers = require('./helpers/testHelpers');
const factory = require('./helpers/testDataFactory');

describe('Users API', () => {
  let user, token;

  beforeEach(async () => {
    await global.testUtils.cleanDatabase();
  });

  // ---------- GET /api/users/profile ----------
  test('GET /api/users/profile requires auth', async () => {
    await request(app).get('/api/users/profile').expect(401);
  });

  test('GET /api/users/profile returns profile when authed', async () => {
    const { user, token } = await testHelpers.createAuthenticatedUser({ email: 'me@test.com' });
    await global.testDb.userPreferences.create({
      data: factory.createUserPreferences(user.id),
    });

    const res = await request(app)
      .get('/api/users/profile')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(res.body.data.user).toEqual(expect.objectContaining({
      id: user.id,
      email: user.email,
      name: user.name,
    }));
  });

  test('GET /api/users/profile returns 401 when user not found (deleted user)', async () => {
    const { user, token } = await testHelpers.createAuthenticatedUser({ email: 'willbedeleted@test.com' });
    
    await global.testDb.user.delete({ where: { id: user.id } });

    const res = await request(app)
      .get('/api/users/profile')
      .set('Authorization', `Bearer ${token}`)
      .expect(401);

    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Invalid Token!');
  });

  // ---------- PUT /api/users/profile ----------
  test('PUT /api/users/profile updates user name successfully', async () => {
    const { user, token } = await testHelpers.createAuthenticatedUser({ email: 'update@test.com' });

    const payload = { name: 'Updated Name' };
    const res = await request(app)
      .put('/api/users/profile')
      .set('Authorization', `Bearer ${token}`)
      .send(payload)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe('Profile updated successfully');
    expect(res.body.data.user.name).toBe('Updated Name');
    expect(res.body.data.user.email).toBe(user.email); // email unchanged
  });

  test('PUT /api/users/profile updates user email successfully', async () => {
    const { user, token } = await testHelpers.createAuthenticatedUser({ email: 'oldemail@test.com' });

    const payload = { email: 'newemail@test.com' };
    const res = await request(app)
      .put('/api/users/profile')
      .set('Authorization', `Bearer ${token}`)
      .send(payload)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe('newemail@test.com');
    expect(res.body.data.user.name).toBe(user.name); // name unchanged
  });

  test('PUT /api/users/profile updates both name and email', async () => {
    const { user, token } = await testHelpers.createAuthenticatedUser({ email: 'both@test.com' });

    const payload = { name: 'New Name', email: 'newemail@test.com' };
    const res = await request(app)
      .put('/api/users/profile')
      .set('Authorization', `Bearer ${token}`)
      .send(payload)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.user.name).toBe('New Name');
    expect(res.body.data.user.email).toBe('newemail@test.com');
  });

  test('PUT /api/users/profile returns 400 when no fields provided', async () => {
    const { user, token } = await testHelpers.createAuthenticatedUser({ email: 'empty@test.com' });

    const res = await request(app)
      .put('/api/users/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({})
      .expect(400);

    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('At least one field (name or email) is required');
  });

  test('PUT /api/users/profile returns 400 when email is not a string', async () => {
    const { user, token } = await testHelpers.createAuthenticatedUser({ email: 'type@test.com' });

    const payload = { email: 123 };
    const res = await request(app)
      .put('/api/users/profile')
      .set('Authorization', `Bearer ${token}`)
      .send(payload)
      .expect(400);

    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Email must be a string');
  });

  test('PUT /api/users/profile returns 400 when name is not a string', async () => {
    const { user, token } = await testHelpers.createAuthenticatedUser({ email: 'name@test.com' });

    const payload = { name: 123 };
    const res = await request(app)
      .put('/api/users/profile')
      .set('Authorization', `Bearer ${token}`)
      .send(payload)
      .expect(400);

    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Name must be at least 2 characters');
  });

  test('PUT /api/users/profile returns 400 when name is too short', async () => {
    const { user, token } = await testHelpers.createAuthenticatedUser({ email: 'short@test.com' });

    const payload = { name: 'A' };
    const res = await request(app)
      .put('/api/users/profile')
      .set('Authorization', `Bearer ${token}`)
      .send(payload)
      .expect(400);

    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Name must be at least 2 characters');
  });

  test('PUT /api/users/profile returns 409 when email is already taken', async () => {
    const { user: user1, token: token1 } = await testHelpers.createAuthenticatedUser({ email: 'user1@test.com' });
    const { user: user2, token: token2 } = await testHelpers.createAuthenticatedUser({ email: 'user2@test.com' });

    const payload = { email: 'user1@test.com' };
    const res = await request(app)
      .put('/api/users/profile')
      .set('Authorization', `Bearer ${token2}`)
      .send(payload)
      .expect(409);

    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Email already in use');
  });

  test('PUT /api/users/profile allows updating to same email', async () => {
    const { user, token } = await testHelpers.createAuthenticatedUser({ email: 'same@test.com' });

    // Update to the same email should work
    const payload = { email: 'same@test.com', name: 'Updated Name' };
    const res = await request(app)
      .put('/api/users/profile')
      .set('Authorization', `Bearer ${token}`)
      .send(payload)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe('same@test.com');
    expect(res.body.data.user.name).toBe('Updated Name');
  });

  // ---------- GET /api/users/preferences ----------
  test('GET /api/users/preferences requires auth', async () => {
    await request(app).get('/api/users/preferences').expect(401);
  });

  test('GET /api/users/preferences returns existing preferences', async () => {
    const { user, token } = await testHelpers.createAuthenticatedUser({ email: 'existing@test.com' });
    
    const prefsData = factory.createUserPreferences(user.id, { 
      minPrice: 600000, 
      maxPrice: 1000000, 
      propertyTypes: ['house']
    });
    await global.testDb.userPreferences.create({ data: prefsData });

    const res = await request(app)
      .get('/api/users/preferences')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.preferences).toEqual(expect.objectContaining({
      userId: user.id,
      minPrice: 600000,
      maxPrice: 1000000,
      propertyTypes: ['house'],
    }));
  });

  test('GET /api/users/preferences creates default preferences when none exist', async () => {
    const { user, token } = await testHelpers.createAuthenticatedUser({ email: 'defaults@test.com' });

    const res = await request(app)
      .get('/api/users/preferences')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.preferences).toEqual(expect.objectContaining({
      userId: user.id,
      minPrice: null,
      maxPrice: null,
      preferredSuburbs: [],
      propertyTypes: [],
      minBedrooms: null,
      maxBedrooms: null,
    }));

    const dbPrefs = await global.testDb.userPreferences.findUnique({ where: { userId: user.id } });
    expect(dbPrefs).not.toBeNull();
  });

  // ---------- PUT /api/users/preferences ----------
  test('PUT /api/users/preferences updates preferences', async () => {
    const { user, token } = await testHelpers.createAuthenticatedUser({ email: 'prefs@test.com' });
    await global.testDb.userPreferences.create({
      data: factory.createUserPreferences(user.id, { minPrice: 500000, maxPrice: 900000 }),
    });

    const payload = { minPrice: 650000, maxPrice: 1200000, propertyTypes: ['apartment'] };
    const res = await request(app)
      .put('/api/users/preferences')
      .set('Authorization', `Bearer ${token}`)
      .send(payload)
      .expect(200);

    const updated = await global.testDb.userPreferences.findUnique({ where: { userId: user.id } });
    expect(updated.minPrice).toBe(650000);
    expect(updated.maxPrice).toBe(1200000);
    expect(updated.propertyTypes).toContain('apartment');
  });

  test('PUT /api/users/preferences creates preferences if none exist', async () => {
    const { user, token } = await testHelpers.createAuthenticatedUser({ email: 'create@test.com' });

    const payload = { 
      minPrice: 400000, 
      maxPrice: 800000, 
      propertyTypes: ['house', 'apartment'],
      preferredSuburbs: ['Sydney', 'Melbourne'],
      minBedrooms: 2,
      maxBedrooms: 4
    };
    
    const res = await request(app)
      .put('/api/users/preferences')
      .set('Authorization', `Bearer ${token}`)
      .send(payload)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe('Preferences updated successfully');

    const created = await global.testDb.userPreferences.findUnique({ where: { userId: user.id } });
    expect(created.minPrice).toBe(400000);
    expect(created.maxPrice).toBe(800000);
    expect(created.propertyTypes).toEqual(['house', 'apartment']);
    expect(created.preferredSuburbs).toEqual(['Sydney', 'Melbourne']);
  });

  test('PUT /api/users/preferences validates basic section - minPrice', async () => {
    const { user, token } = await testHelpers.createAuthenticatedUser({ email: 'validate@test.com' });

    const payload = { section: 'basic', minPrice: -100 };
    const res = await request(app)
      .put('/api/users/preferences')
      .set('Authorization', `Bearer ${token}`)
      .send(payload)
      .expect(400);

    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('minPrice must be a positive number');
  });

  test('PUT /api/users/preferences validates basic section - maxPrice', async () => {
    const { user, token } = await testHelpers.createAuthenticatedUser({ email: 'validate2@test.com' });

    const payload = { section: 'basic', maxPrice: -100 };
    const res = await request(app)
      .put('/api/users/preferences')
      .set('Authorization', `Bearer ${token}`)
      .send(payload)
      .expect(400);

    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('maxPrice must be a positive number');
  });

  test('PUT /api/users/preferences validates basic section - price range', async () => {
    const { user, token } = await testHelpers.createAuthenticatedUser({ email: 'range@test.com' });

    const payload = { section: 'basic', minPrice: 800000, maxPrice: 600000 };
    const res = await request(app)
      .put('/api/users/preferences')
      .set('Authorization', `Bearer ${token}`)
      .send(payload)
      .expect(400);

    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Minimum price cannot be greater than maximum price');
  });

  test('PUT /api/users/preferences validates basic section - minBedrooms', async () => {
    const { user, token } = await testHelpers.createAuthenticatedUser({ email: 'bed1@test.com' });

    const payload = { section: 'basic', minBedrooms: -1 };
    const res = await request(app)
      .put('/api/users/preferences')
      .set('Authorization', `Bearer ${token}`)
      .send(payload)
      .expect(400);

    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('minBedrooms must be a positive number');
  });

  test('PUT /api/users/preferences validates basic section - maxBedrooms', async () => {
    const { user, token } = await testHelpers.createAuthenticatedUser({ email: 'bed2@test.com' });

    const payload = { section: 'basic', maxBedrooms: -1 };
    const res = await request(app)
      .put('/api/users/preferences')
      .set('Authorization', `Bearer ${token}`)
      .send(payload)
      .expect(400);

    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('maxBedrooms must be a positive number');
  });

  test('PUT /api/users/preferences validates basic section - bedroom range', async () => {
    const { user, token } = await testHelpers.createAuthenticatedUser({ email: 'bedrange@test.com' });

    const payload = { section: 'basic', minBedrooms: 4, maxBedrooms: 2 };
    const res = await request(app)
      .put('/api/users/preferences')
      .set('Authorization', `Bearer ${token}`)
      .send(payload)
      .expect(400);

    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Minimum bedrooms cannot be greater than maximum bedrooms');
  });

  test('PUT /api/users/preferences validates preferredSuburbs array', async () => {
    const { user, token } = await testHelpers.createAuthenticatedUser({ email: 'suburbs@test.com' });

    const payload = { preferredSuburbs: 'not an array' };
    const res = await request(app)
      .put('/api/users/preferences')
      .set('Authorization', `Bearer ${token}`)
      .send(payload)
      .expect(400);

    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('preferredSuburbs must be an array');
  });

  test('PUT /api/users/preferences validates propertyTypes array', async () => {
    const { user, token } = await testHelpers.createAuthenticatedUser({ email: 'types@test.com' });

    const payload = { propertyTypes: 'not an array' };
    const res = await request(app)
      .put('/api/users/preferences')
      .set('Authorization', `Bearer ${token}`)
      .send(payload)
      .expect(400);

    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('propertyTypes must be an array');
  });

  test('PUT /api/users/preferences updates advanced preferences', async () => {
    const { user, token } = await testHelpers.createAuthenticatedUser({ email: 'advanced@test.com' });

    const payload = {
      rentalYieldEnabled: true,
      rentalYieldMin: 5.0,
      capitalGrowthPotentialEnabled: true,
      capitalGrowthPotentialMin: 3.5,
      schoolProximityEnabled: true,
      schoolProximityMax: 2.0,
      transportProximityEnabled: true,
      transportProximityMax: 1.5
    };
    
    const res = await request(app)
      .put('/api/users/preferences')
      .set('Authorization', `Bearer ${token}`)
      .send(payload)
      .expect(200);

    expect(res.body.success).toBe(true);

    const updated = await global.testDb.userPreferences.findUnique({ where: { userId: user.id } });
    expect(updated.rentalYieldEnabled).toBe(true);
    expect(updated.rentalYieldMin).toBe(5.0);
    expect(updated.capitalGrowthPotentialEnabled).toBe(true);
    expect(updated.capitalGrowthPotentialMin).toBe(3.5);
    expect(updated.schoolProximityEnabled).toBe(true);
    expect(updated.schoolProximityMax).toBe(2.0);
    expect(updated.transportProximityEnabled).toBe(true);
    expect(updated.transportProximityMax).toBe(1.5);
  });

  test('PUT /api/users/preferences updates section-specific message', async () => {
    const { user, token } = await testHelpers.createAuthenticatedUser({ email: 'section@test.com' });

    const payload = { section: 'basic', minPrice: 500000 };
    const res = await request(app)
      .put('/api/users/preferences')
      .set('Authorization', `Bearer ${token}`)
      .send(payload)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe('Basic preferences updated successfully');
  });

  test('PUT /api/users/preferences requires auth', async () => {
    await request(app)
      .put('/api/users/preferences')
      .send({ minPrice: 500000 })
      .expect(401);
  });
});
