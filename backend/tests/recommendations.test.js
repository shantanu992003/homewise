const request = require('supertest');
const app = require('../src/app');
const RecommendationService = require('../src/services/Recommendation/RecommendationService');

// Mock RecommendationService
jest.mock('../src/services/Recommendation/RecommendationService');

describe('Recommendations API', () => {
  let token, user;

  beforeEach(async () => {
    jest.clearAllMocks();
    
    await global.testUtils.cleanDatabase();
    
    const auth = await global.testUtils.createTestUser({ email: 'recommend@test.com' });
    token = global.testUtils.generateTestToken(auth.id);
    user = auth;
  });

  // ---------- GET /api/recommendations ----------
  test('GET /api/recommendations returns recommendations for authenticated user', async () => {
    const mockRecommendations = [
      { id: '1', address: 'Test Property 1', price: 800000 },
      { id: '2', address: 'Test Property 2', price: 900000 }
    ];

    RecommendationService.getRecommendations.mockResolvedValue(mockRecommendations);

    const res = await request(app)
      .get('/api/recommendations')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data).toEqual(mockRecommendations);
    expect(RecommendationService.getRecommendations).toHaveBeenCalledWith(user.id);
  });

  test('GET /api/recommendations handles missing authorization header', async () => {
    const mockRecommendations = [
      { id: '1', address: 'Generic Property 1', price: 700000 }
    ];
    
    RecommendationService.getRecommendations.mockResolvedValue(mockRecommendations);

    const res = await request(app)
      .get('/api/recommendations')
      .expect(401);

    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain('token');
  });

  test('GET /api/recommendations handles invalid token format', async () => {
    const res = await request(app)
      .get('/api/recommendations')
      .set('Authorization', 'InvalidTokenFormat')
      .expect(401);

    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain('token');
  });

  test('GET /api/recommendations handles RecommendationService error', async () => {
    RecommendationService.getRecommendations.mockRejectedValue(new Error('Service error'));

    const res = await request(app)
      .get('/api/recommendations')
      .set('Authorization', `Bearer ${token}`)
      .expect(500);

    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Server error');
    expect(RecommendationService.getRecommendations).toHaveBeenCalledWith(user.id);
  });

  test('GET /api/recommendations handles JWT verification error', async () => {
    const invalidToken = 'invalid.jwt.token';

    const res = await request(app)
      .get('/api/recommendations')
      .set('Authorization', `Bearer ${invalidToken}`)
      .expect(401);

    expect(res.body.success).toBe(false);
  });

  test('GET /api/recommendations works with valid token and successful service call', async () => {
    const mockRecommendations = [
      { 
        id: '123', 
        address: 'Recommended Property', 
        price: 850000,
        explanation: 'Based on your preferences'
      }
    ];
    
    RecommendationService.getRecommendations.mockResolvedValue(mockRecommendations);

    const res = await request(app)
      .get('/api/recommendations')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data).toEqual(mockRecommendations);
    expect(RecommendationService.getRecommendations).toHaveBeenCalledTimes(1);
    expect(RecommendationService.getRecommendations).toHaveBeenCalledWith(user.id);
  });
});