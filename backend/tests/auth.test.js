const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const { prisma } = require('../src/config/database');
const factory = require('./helpers/testDataFactory');

describe('Auth', () => {
  // Silence noisy logs/warnings from app bootstrap or missing keys
  let origLog, origWarn;
  beforeAll(async () => {
    origLog = console.log;
    origWarn = console.warn;
    console.log = jest.fn();
    console.warn = jest.fn();
  });

  afterAll(async () => {
    console.log = origLog;
    console.warn = origWarn;
  });

  afterEach(async () => {
    // clean DB between tests
    await prisma.userPreferences.deleteMany();
    await prisma.user.deleteMany();
  });

  test('registers a new user and returns token + user (no preferences)', async () => {
    const payload = factory.createRegistrationPayload();
    const res = await request(app)
      .post('/api/auth/register')
      .send(payload)
      .expect(201);

    // Shape checks (not permissive beyond what your API returns)
    expect(res.body).toHaveProperty('data');
    expect(res.body.data).toHaveProperty('token');
    expect(typeof res.body.data.token).toBe('string');

    const { user } = res.body.data;
    expect(user).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        email: payload.email,            // exact match (no forced lowercasing)
        name: payload.name,
      })
    );
    expect(user).not.toHaveProperty('password');

    // Ensure user actually persisted
    const dbUser = await prisma.user.findUnique({ where: { email: payload.email } });
    expect(dbUser).not.toBeNull();
    // Default preferences are created
    const prefs = await prisma.userPreferences.findUnique({ where: { userId: dbUser.id } });
    expect(prefs).not.toBeNull();

    // Token decodes with userId = created user
    const decoded = jwt.verify(res.body.data.token, process.env.JWT_SECRET);
    expect(decoded).toHaveProperty('userId', dbUser.id);
  });

  test('registers with preferences and persists them', async () => {
    const payload = factory.createRegistrationPayload({
      preferences: {
        minPrice: 500000,
        maxPrice: 900000,
        preferredSuburbs: ['Bondi', 'Parramatta'],
        propertyTypes: ['house', 'apartment'],
        minBedrooms: 2,
        maxBedrooms: 4,
        rentalYieldEnabled: true,
        rentalYieldMin: 3.5,
        capitalGrowthPotentialEnabled: true,
        capitalGrowthPotentialMin: 6.0,
        schoolProximityEnabled: true,
        schoolProximityMax: 1500,
        transportProximityEnabled: true,
        transportProximityMax: 1000,
      },
    });

    const res = await request(app).post('/api/auth/register').send(payload).expect(201);
    const { user } = res.body.data;

    const prefs = await prisma.userPreferences.findUnique({ where: { userId: user.id } });
    expect(prefs).not.toBeNull();
    expect(prefs).toEqual(
      expect.objectContaining({
        minPrice: 500000,
        maxPrice: 900000,
        preferredSuburbs: ['Bondi', 'Parramatta'],
        propertyTypes: ['house', 'apartment'],
        minBedrooms: 2,
        maxBedrooms: 4,
        rentalYieldEnabled: true,
        rentalYieldMin: 3.5,
        capitalGrowthPotentialEnabled: true,
        capitalGrowthPotentialMin: 6.0,
        schoolProximityEnabled: true,
        schoolProximityMax: 1500,
        transportProximityEnabled: true,
        transportProximityMax: 1000,
      })
    );
  });

  test('400 when missing email or password on register', async () => {
    await request(app).post('/api/auth/register').send({ email: '', password: 'x' }).expect(400);
    await request(app).post('/api/auth/register').send({ email: 'a@b.com', password: '' }).expect(400);
    await request(app).post('/api/auth/register').send({}).expect(400);
  });

  test('prevents duplicate email (409) with expected message', async () => {
    const payload = factory.createRegistrationPayload({ email: 'dupe@test.com' });
    await request(app).post('/api/auth/register').send(payload).expect(201);

    const dupe = await request(app).post('/api/auth/register').send(payload).expect(409);

    // Expect your exact message (keeps it strict)
    expect(dupe.body).toHaveProperty('message');
    expect(dupe.body.message).toBe(
      'This Email is already associated with a User! Try logging in instead.'
    );
  });

  test('logs in and can hit /me', async () => {
    const payload = factory.createRegistrationPayload({ email: 'login@test.com' });
    await request(app).post('/api/auth/register').send(payload).expect(201);

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: payload.email, password: payload.password })
      .expect(200);

    expect(login.body).toHaveProperty('data.token');
    const token = login.body.data.token;

    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`).expect(200);
    expect(me.body).toHaveProperty('data.user.email', payload.email);
    expect(me.body.data.user).not.toHaveProperty('password');
  });

  test('401 on /me without token', async () => {
    await request(app).get('/api/auth/me').expect(401);
  });

  test('400 when missing email or password on login', async () => {
    await request(app).post('/api/auth/login').send({ email: '', password: 'x' }).expect(400);
    await request(app).post('/api/auth/login').send({ email: 'a@b.com', password: '' }).expect(400);
    await request(app).post('/api/auth/login').send({}).expect(400);
  });

  test('rejects invalid credentials (401)', async () => {
    const payload = factory.createRegistrationPayload({ email: 'badpw@test.com' });
    await request(app).post('/api/auth/register').send(payload).expect(201);

    // wrong password
    const bad = await request(app)
      .post('/api/auth/login')
      .send({ email: payload.email, password: 'wrong' })
      .expect(401);

    expect(bad.body).toHaveProperty('message', 'Invalid Username or Password!');
  });
});
