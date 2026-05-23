const request = require('supertest');
const app = require('../src/app');
const { prisma } = require('../src/config/database');
const testHelpers = require('./helpers/testHelpers');

describe('Interactions API', () => {
  let token, user, property1, property2;

  // Quiet logs in this suite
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
    const auth = await testHelpers.createAuthenticatedUser({ email: 'interact@test.com' });
    token = auth.token;
    user = auth.user;

    const created1 = await testHelpers.createPropertyWithSuburb();
    property1 = created1.property;

    const created2 = await testHelpers.createPropertyWithSuburb();
    property2 = created2.property;
  });

  afterEach(async () => {
    await prisma.userInteraction.deleteMany();
    await prisma.savedProperty.deleteMany();
    // leave properties/suburbs intact if helpers reuse them across tests
    await prisma.user.deleteMany();
  });

  // ---------- /search ----------
  test('POST /api/interactions/search tracks a search by query', async () => {
    const payload = { searchQuery: 'Bondi', filters: { bedrooms: 2 } };
    const res = await request(app)
      .post('/api/interactions/search')
      .set('Authorization', `Bearer ${token}`)
      .send(payload)
      .expect(200);

    expect(res.body).toHaveProperty('data.interaction');
    const count = await prisma.userInteraction.count({
      where: { userId: user.id, interactionType: 'SEARCH' },
    });
    expect(count).toBe(1);
  });

  test('POST /api/interactions/search 400 when no query and no filters', async () => {
    await request(app)
      .post('/api/interactions/search')
      .set('Authorization', `Bearer ${token}`)
      .send({})
      .expect(400);
  });

  // ---------- /save ----------
  test('POST /api/interactions/save tracks a SAVE and upserts saved_properties', async () => {
    await request(app)
      .post('/api/interactions/save')
      .set('Authorization', `Bearer ${token}`)
      .send({ propertyId: property1.id })
      .expect(200);

    // Interaction created
    const saves = await prisma.userInteraction.count({
      where: { userId: user.id, propertyId: property1.id, interactionType: 'SAVE' },
    });
    expect(saves).toBe(1);

    // saved_properties upserted
    const saved = await prisma.savedProperty.findUnique({
      where: { userId_propertyId: { userId: user.id, propertyId: property1.id } },
    });
    expect(saved).not.toBeNull();

    // Idempotent upsert, but SAVE interaction should record again
    await request(app)
      .post('/api/interactions/save')
      .set('Authorization', `Bearer ${token}`)
      .send({ propertyId: property1.id })
      .expect(200);

    const savesAgain = await prisma.userInteraction.count({
      where: { userId: user.id, propertyId: property1.id, interactionType: 'SAVE' },
    });
    expect(savesAgain).toBe(2);

    const savedStillOne = await prisma.savedProperty.findMany({
      where: { userId: user.id, propertyId: property1.id },
    });
    expect(savedStillOne.length).toBe(1);
  });

  test('POST /api/interactions/save 400 without propertyId', async () => {
    await request(app)
      .post('/api/interactions/save')
      .set('Authorization', `Bearer ${token}`)
      .send({})
      .expect(400);
  });

  // ---------- /view ----------
  test('POST /api/interactions/view tracks a VIEW and suppresses repeat within 5 mins', async () => {
    // First view
    const first = await request(app)
      .post('/api/interactions/view')
      .set('Authorization', `Bearer ${token}`)
      .send({ propertyId: property1.id })
      .expect(200);

    // Check initial VIEW count
    let views = await prisma.userInteraction.findMany({
      where: { userId: user.id, propertyId: property1.id, interactionType: 'VIEW' },
      orderBy: { timestamp: 'desc' },
    });
    expect(views.length).toBe(2);

    // Immediate second view should NOT create a new record (within 5 minutes)
    const second = await request(app)
      .post('/api/interactions/view')
      .set('Authorization', `Bearer ${token}`)
      .send({ propertyId: property1.id })
      .expect(200);

    views = await prisma.userInteraction.findMany({
      where: { userId: user.id, propertyId: property1.id, interactionType: 'VIEW' },
    });
    expect(views.length).toBe(2);
  });

  test('POST /api/interactions/view 400 without propertyId; 404 when property not found', async () => {
    await request(app)
      .post('/api/interactions/view')
      .set('Authorization', `Bearer ${token}`)
      .send({})
      .expect(400);

    await request(app)
      .post('/api/interactions/view')
      .set('Authorization', `Bearer ${token}`)
      .send({ propertyId: 'nonexistent' })
      .expect(404);
  });

  // ---------- /compare ----------
  test('POST /api/interactions/compare creates COMPARE interactions for each property', async () => {
    const res = await request(app)
      .post('/api/interactions/compare')
      .set('Authorization', `Bearer ${token}`)
      .send({ propertyIds: [property1.id, property2.id] })
      .expect(200);

    const compares = await prisma.userInteraction.findMany({
      where: { userId: user.id, interactionType: 'COMPARE' },
    });
    expect(compares.length).toBe(2);
    // metadata comparedWith should exclude self
    compares.forEach((i) => {
      expect(i.metadata).toBeTruthy();
      expect(i.metadata.comparedWith).toBeInstanceOf(Array);
      expect(i.metadata.comparedWith).not.toContain(i.propertyId);
    });
  });

  test('POST /api/interactions/compare 400 if < 2 ids; 404 if any missing', async () => {
    await request(app)
      .post('/api/interactions/compare')
      .set('Authorization', `Bearer ${token}`)
      .send({ propertyIds: [property1.id] })
      .expect(400);

    await request(app)
      .post('/api/interactions/compare')
      .set('Authorization', `Bearer ${token}`)
      .send({ propertyIds: [property1.id, 'missing-id'] })
      .expect(404);
  });

  // ---------- /filter ----------
  test('POST /api/interactions/filter records FILTER usage', async () => {
    const res = await request(app)
      .post('/api/interactions/filter')
      .set('Authorization', `Bearer ${token}`)
      .send({ filters: { minPrice: 600000, bedrooms: 3 } })
      .expect(200);

    const filters = await prisma.userInteraction.count({
      where: { userId: user.id, interactionType: 'FILTER' },
    });
    expect(filters).toBe(1);
  });

  test('POST /api/interactions/filter 400 when filters missing/empty', async () => {
    await request(app)
      .post('/api/interactions/filter')
      .set('Authorization', `Bearer ${token}`)
      .send({})
      .expect(400);

    await request(app)
      .post('/api/interactions/filter')
      .set('Authorization', `Bearer ${token}`)
      .send({ filters: {} })
      .expect(400);
  });

  // ---------- /history ----------
  test('GET /api/interactions/history returns paginated interactions and supports type filter', async () => {
    // seed some interactions
    await prisma.userInteraction.createMany({
      data: [
        { userId: user.id, propertyId: property1.id, interactionType: 'VIEW' },
        { userId: user.id, propertyId: property1.id, interactionType: 'SAVE' },
        { userId: user.id, propertyId: property2.id, interactionType: 'VIEW' },
        { userId: user.id, propertyId: null, interactionType: 'SEARCH', metadata: { q: 'bondi' } },
      ],
    });

    const page1 = await request(app)
      .get('/api/interactions/history?page=1&limit=2')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(page1.body).toHaveProperty('data.pagination.total');
    expect(page1.body.data.interactions.length).toBeLessThanOrEqual(2);

    const onlyViews = await request(app)
      .get('/api/interactions/history?type=VIEW&limit=10')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    const allViewsAreViews = onlyViews.body.data.interactions.every(
      (i) => i.interactionType === 'VIEW'
    );
    expect(allViewsAreViews).toBe(true);
  });

  // ---------- /stats ----------
  test('GET /api/interactions/stats aggregates counts and lists recently viewed', async () => {
    await prisma.userInteraction.createMany({
      data: [
        { userId: user.id, propertyId: property1.id, interactionType: 'VIEW' },
        { userId: user.id, propertyId: property1.id, interactionType: 'SAVE' },
        { userId: user.id, propertyId: property2.id, interactionType: 'VIEW' },
      ],
    });

    const res = await request(app)
      .get('/api/interactions/stats')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(res.body).toHaveProperty('data.interactionCounts');
    // keys are lowercased by the route
    const counts = res.body.data.interactionCounts;
    expect(counts.view).toBeGreaterThanOrEqual(2);
    expect(Array.isArray(res.body.data.recentlyViewed)).toBe(true);
  });

  // ---------- Auth guard ----------
  test('rejects all interaction routes without auth', async () => {
    const endpoints = [
      { m: 'post', url: '/api/interactions/search', body: { searchQuery: 'x' } },
      { m: 'post', url: '/api/interactions/save', body: { propertyId: property1.id } },
      { m: 'post', url: '/api/interactions/view', body: { propertyId: property1.id } },
      { m: 'post', url: '/api/interactions/compare', body: { propertyIds: [property1.id, property2.id] } },
      { m: 'post', url: '/api/interactions/filter', body: { filters: { x: 1 } } },
      { m: 'get',  url: '/api/interactions/history' },
      { m: 'get',  url: '/api/interactions/stats' },
    ];

    for (const e of endpoints) {
      const req = request(app)[e.m](e.url);
      if (e.body) req.send(e.body);
      await req.expect(401);
    }
  });
});
