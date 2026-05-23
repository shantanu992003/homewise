const request = require('supertest');
const app = require('../src/app');

describe('Error handling & 404', () => {
  test('unknown route returns json 404', async () => {
    const res = await request(app).get('/api/does-not-exist').expect(404);
    expect(res.body).toEqual(expect.objectContaining({
      success: false,
      message: expect.stringMatching(/not found/i),
    }));
  });
});
