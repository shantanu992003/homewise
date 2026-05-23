// tests/saved.test.js
const request = require('supertest');
const app = require('../src/app');
const { prisma } = require('../src/config/database');
const testHelpers = require('./helpers/testHelpers');

describe('Saved Properties API', () => {
  let token, user, propA, propB;

  // Keep logs quiet (avoids GOOGLE_MAPS_API_KEY warn from other routers)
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
    // Clean tables this suite touches
    await prisma.userInteraction.deleteMany();
    await prisma.savedProperty.deleteMany();
    await prisma.property.deleteMany();
    await prisma.suburb.deleteMany();
    await prisma.user.deleteMany();

    // Auth + seed 2 properties
    const auth = await testHelpers.createAuthenticatedUser({ email: 'saved@test.com' });
    token = auth.token;
    user = auth.user;

    const a = await testHelpers.createPropertyWithSuburb({
      address: '1 Alpha St',
      suburb: 'Testsburg',
      postcode: '2000',
      price: 600000,
      propertyType: 'apartment',
      bedrooms: 2,
      bathrooms: 1,
    });
    propA = a.property;

    const b = await testHelpers.createPropertyWithSuburb({
      address: '2 Beta Ave',
      suburb: 'Testsburg',
      postcode: '2000',
      price: 900000,
      propertyType: 'house',
      bedrooms: 3,
      bathrooms: 2,
    });
    propB = b.property;
  });

  afterEach(async () => {
    await prisma.userInteraction.deleteMany();
    await prisma.savedProperty.deleteMany();
    await prisma.property.deleteMany();
    await prisma.suburb.deleteMany();
    await prisma.user.deleteMany();
  });

  // ---------- POST /api/saved ----------
  test('POST /api/saved saves a property and tracks SAVE interaction', async () => {
    const res = await request(app)
      .post('/api/saved')
      .set('Authorization', `Bearer ${token}`)
      .send({ propertyId: propA.id, notes: 'Looks good' })
      .expect(201);

    const saved = res.body.data.savedProperty;
    expect(saved).toEqual(
      expect.objectContaining({
        userId: user.id,
        propertyId: propA.id,
        notes: 'Looks good',
      })
    );
    // Interaction recorded
    const saves = await prisma.userInteraction.count({
      where: { userId: user.id, propertyId: propA.id, interactionType: 'SAVE' },
    });
    expect(saves).toBe(1);
  });

  test('POST /api/saved 400 when missing propertyId; 404 when property not found; 409 when already saved', async () => {
    // 400 missing
    await request(app)
      .post('/api/saved')
      .set('Authorization', `Bearer ${token}`)
      .send({})
      .expect(400);

    // 404 unknown property
    await request(app)
      .post('/api/saved')
      .set('Authorization', `Bearer ${token}`)
      .send({ propertyId: 'does-not-exist' })
      .expect(404);

    // 409 duplicate
    await request(app)
      .post('/api/saved')
      .set('Authorization', `Bearer ${token}`)
      .send({ propertyId: propA.id })
      .expect(201);

    await request(app)
      .post('/api/saved')
      .set('Authorization', `Bearer ${token}`)
      .send({ propertyId: propA.id })
      .expect(409);
  });

  // ---------- GET /api/saved ----------
  test('GET /api/saved returns paginated list with sort options', async () => {
    // Save both properties
    await request(app).post('/api/saved').set('Authorization', `Bearer ${token}`).send({ propertyId: propA.id }).expect(201);
    await request(app).post('/api/saved').set('Authorization', `Bearer ${token}`).send({ propertyId: propB.id }).expect(201);

    // Default sort: savedAt desc
    const list1 = await request(app)
      .get('/api/saved?page=1&limit=10')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    const payload1 = list1.body.data;
    expect(Array.isArray(payload1.savedProperties)).toBe(true);
    expect(payload1.pagination.total).toBe(2);

    // Sort by price asc
    const list2 = await request(app)
      .get('/api/saved?sortBy=price&sortOrder=asc')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    const items2 = list2.body.data.savedProperties;
    expect(items2.length).toBe(2);
    const prices = items2.map((r) => r.property.price);
    expect(prices).toEqual([600000, 900000]); // propA then propB
  });

  test('GET /api/saved requires auth', async () => {
    await request(app).get('/api/saved').expect(401);
  });

  // ---------- GET /api/saved/check/:propertyId ----------
  test('GET /api/saved/check/:propertyId returns isSaved true with object when saved; false/null when not', async () => {
    // Not saved yet
    const notSaved = await request(app)
      .get(`/api/saved/check/${propA.id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(notSaved.body.data).toEqual(
      expect.objectContaining({ isSaved: false, savedProperty: null })
    );

    // Save then check again
    await request(app).post('/api/saved').set('Authorization', `Bearer ${token}`).send({ propertyId: propA.id }).expect(201);

    const saved = await request(app)
      .get(`/api/saved/check/${propA.id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(saved.body.data.isSaved).toBe(true);
    expect(saved.body.data.savedProperty).toEqual(
      expect.objectContaining({ userId: user.id, propertyId: propA.id })
    );
  });

  test('GET /api/saved/check/:propertyId requires auth', async () => {
    await request(app).get(`/api/saved/check/${propA.id}`).expect(401);
  });

  // ---------- PUT /api/saved/:propertyId ----------
  test('PUT /api/saved/:propertyId updates notes for a saved property', async () => {
    await request(app).post('/api/saved').set('Authorization', `Bearer ${token}`).send({ propertyId: propA.id }).expect(201);

    const res = await request(app)
      .put(`/api/saved/${propA.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ notes: '  Updated inspection date  ' }) // ensure trim() behavior
      .expect(200);

    const updated = res.body.data.savedProperty;
    expect(updated).toEqual(
      expect.objectContaining({
        userId: user.id,
        propertyId: propA.id,
        notes: 'Updated inspection date',
      })
    );
  });

  test('PUT /api/saved/:propertyId 404 when not saved; requires auth', async () => {
    await request(app)
      .put(`/api/saved/${propA.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ notes: 'x' })
      .expect(404);

    await request(app).put(`/api/saved/${propA.id}`).send({ notes: 'x' }).expect(401);
  });

  // ---------- DELETE /api/saved/:propertyId ----------
  test('DELETE /api/saved/:propertyId removes saved property and tracks UNSAVE', async () => {
    await request(app).post('/api/saved').set('Authorization', `Bearer ${token}`).send({ propertyId: propB.id }).expect(201);

    await request(app)
      .delete(`/api/saved/${propB.id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    const count = await prisma.savedProperty.count({
      where: { userId: user.id, propertyId: propB.id },
    });
    expect(count).toBe(0);

    const unsaves = await prisma.userInteraction.count({
      where: { userId: user.id, propertyId: propB.id, interactionType: 'UNSAVE' },
    });
    expect(unsaves).toBe(1);
  });

  test('DELETE /api/saved/:propertyId 404 when not saved; requires auth', async () => {
    await request(app)
      .delete(`/api/saved/${propA.id}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(404);

    await request(app).delete(`/api/saved/${propA.id}`).expect(401);
  });

  // ---------- Auth guard for POST as well ----------
  test('POST /api/saved requires auth', async () => {
    await request(app).post('/api/saved').send({ propertyId: propA.id }).expect(401);
  });
});
