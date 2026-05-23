const request = require('supertest');
const app = require('../src/app');
const { seedTestData } = require('./fixtures/testSeed');

describe('Search API', () => {
  beforeAll(async () => {
    await seedTestData();
  });

  describe('GET /api/search/properties', () => {
    test('returns results for a basic query', async () => {
      const res = await request(app)
        .get('/api/search/properties')
        .query({ query: 'Test' })
        .expect(200);

      expect(res.body).toHaveProperty('data');
      expect(res.body.data).toHaveProperty('properties');
      expect(Array.isArray(res.body.data.properties)).toBe(true);

      if (res.body.data.properties.length) {
        expect(res.body.data.properties[0]).toEqual(
          expect.objectContaining({
            address: expect.any(String),
            suburb: expect.any(String),
            mapEmbedUrl: expect.any(String),
          })
        );
      }
    });

    test('supports paging params', async () => {
      const res = await request(app)
        .get('/api/search/properties')
        .query({ query: 'Test', page: 1, limit: 5 })
        .expect(200);

      expect(res.body.data.pagination).toMatchObject({
        page: 1,
        limit: 5,
      });
      expect(res.body.data.properties.length).toBeLessThanOrEqual(5);
    });

    test('filters by suburb and price range', async () => {
      const res = await request(app)
        .get('/api/search/properties')
        .query({
          suburb: 'Sydney',
          minPrice: 500000,
          maxPrice: 1500000,
        })
        .expect(200);

      const props = res.body.data.properties;
      for (const p of props) {
        expect(p.suburb.toLowerCase()).toContain('sydney');
        expect(p.price).toBeGreaterThanOrEqual(500000);
        expect(p.price).toBeLessThanOrEqual(1500000);
      }
    });

    test('filters by multiple features', async () => {
      const res = await request(app)
        .get('/api/search/properties')
        .query({ features: 'pool,garage' })
        .expect(200);

      const props = res.body.data.properties;
      for (const p of props) {
        expect(p.features).toEqual(
          expect.arrayContaining(['pool', 'garage'])
        );
      }
    });

    test('sorts results correctly', async () => {
      const res = await request(app)
        .get('/api/search/properties')
        .query({ sortBy: 'price', sortOrder: 'asc' })
        .expect(200);

      const prices = res.body.data.properties.map((p) => p.price);
      const sorted = [...prices].sort((a, b) => a - b);
      expect(prices).toEqual(sorted);
    });

    test('filters by postcode only', async () => {
      const res = await request(app)
        .get('/api/search/properties')
        .query({ postcode: '2000' })
        .expect(200);

      res.body.data.properties.forEach(p => {
        expect(p.postcode).toContain('2000');
      });
    });

    test('filters by minPrice only', async () => {
      const res = await request(app)
        .get('/api/search/properties')
        .query({ minPrice: 1000000 })
        .expect(200);

      res.body.data.properties.forEach(p => {
        expect(p.price).toBeGreaterThanOrEqual(1000000);
      });
    });

    test('filters by maxPrice only', async () => {
      const res = await request(app)
        .get('/api/search/properties')
        .query({ maxPrice: 2000000 })
        .expect(200);

      res.body.data.properties.forEach(p => {
        expect(p.price).toBeLessThanOrEqual(2000000);
      });
    });

    test('filters by propertyType', async () => {
      const res = await request(app)
        .get('/api/search/properties')
        .query({ propertyType: 'house' })
        .expect(200);

      res.body.data.properties.forEach(p => {
        expect(p.propertyType.toLowerCase()).toContain('house');
      });
    });

    test('filters by bedrooms range', async () => {
      const res = await request(app)
        .get('/api/search/properties')
        .query({ minBedrooms: 2, maxBedrooms: 4 })
        .expect(200);

      res.body.data.properties.forEach(p => {
        expect(p.bedrooms).toBeGreaterThanOrEqual(2);
        expect(p.bedrooms).toBeLessThanOrEqual(4);
      });
    });

    test('filters by bathrooms range', async () => {
      const res = await request(app)
        .get('/api/search/properties')
        .query({ minBathrooms: 1, maxBathrooms: 3 })
        .expect(200);

      res.body.data.properties.forEach(p => {
        expect(p.bathrooms).toBeGreaterThanOrEqual(1);
        expect(p.bathrooms).toBeLessThanOrEqual(3);
      });
    });

    test('filters by carSpaces range', async () => {
      const res = await request(app)
        .get('/api/search/properties')
        .query({ minCarSpaces: 1, maxCarSpaces: 2 })
        .expect(200);

      res.body.data.properties.forEach(p => {
        expect(p.carSpaces).toBeGreaterThanOrEqual(1);
        expect(p.carSpaces).toBeLessThanOrEqual(2);
      });
    });

    test('filters by landSize range', async () => {
      const res = await request(app)
        .get('/api/search/properties')
        .query({ minLandSize: 200, maxLandSize: 600 })
        .expect(200);

      res.body.data.properties.forEach(p => {
        expect(p.landSize).toBeGreaterThanOrEqual(200);
        expect(p.landSize).toBeLessThanOrEqual(600);
      });
    });

    test('handles invalid sortBy and sortOrder by falling back to defaults', async () => {
      const res = await request(app)
        .get('/api/search/properties')
        .query({ sortBy: 'notAField', sortOrder: 'notAnOrder' })
        .expect(200);

      expect(res.body.data.filters.sortBy).toBe('createdAt');
      expect(res.body.data.filters.sortOrder).toBe('desc');
    });
  });

  describe('GET /api/search/suggestions', () => {
    test('returns suburb suggestions', async () => {
      const res = await request(app)
        .get('/api/search/suggestions')
        .query({ type: 'suburb', query: 'Syd' })
        .expect(200);

      expect(Array.isArray(res.body.data.suggestions)).toBe(true);
      res.body.data.suggestions.forEach((s) =>
        expect(typeof s).toBe('string')
      );
    });

    test('returns address suggestions', async () => {
      const res = await request(app)
        .get('/api/search/suggestions')
        .query({ type: 'address', query: 'Main' })
        .expect(200);

      expect(Array.isArray(res.body.data.suggestions)).toBe(true);
      res.body.data.suggestions.forEach((s) =>
        expect(typeof s).toBe('string')
      );
    });

    test('fails with missing parameters', async () => {
      const res = await request(app)
        .get('/api/search/suggestions')
        .query({ type: 'suburb' })
        .expect(400);

      expect(res.body).toEqual({"message": "Type and query parameters required", "success": false})
    });

    test('fails with invalid type', async () => {
      const res = await request(app)
        .get('/api/search/suggestions')
        .query({ type: 'invalid', query: 'abc' })
        .expect(400);

      expect(res.body).toEqual({"message": "Invalid suggestion type", "success": false})
    });
  });
});
