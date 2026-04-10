const express = require('express');
const request = require('supertest');
const { loginLimiter, apiLimiter } = require('../../src/middlewares/rateLimiter');

describe('rateLimiter middleware', () => {
  describe('loginLimiter', () => {
    let app;

    beforeEach(() => {
      app = express();
      app.use(loginLimiter);
      app.post('/login', (req, res) => res.json({ code: 0, message: 'ok' }));
    });

    it('allows requests within limit', async () => {
      for (let i = 0; i < 5; i++) {
        const res = await request(app).post('/login').send({});
        expect(res.status).toBe(200);
      }
    });

    it('returns 429 after exceeding limit', async () => {
      for (let i = 0; i < 5; i++) {
        await request(app).post('/login').send({});
      }
      const res = await request(app).post('/login').send({});
      expect(res.status).toBe(429);
      expect(res.body).toEqual({
        code: 1008,
        message: '请求过于频繁，请稍后再试',
        data: null,
      });
    });
  });

  describe('apiLimiter', () => {
    let app;

    beforeEach(() => {
      app = express();
      app.use(apiLimiter);
      app.get('/api/data', (req, res) => res.json({ code: 0, data: [] }));
    });

    it('allows requests within limit', async () => {
      for (let i = 0; i < 100; i++) {
        const res = await request(app).get('/api/data');
        expect(res.status).toBe(200);
      }
    });

    it('returns 429 after exceeding limit', async () => {
      for (let i = 0; i < 100; i++) {
        await request(app).get('/api/data');
      }
      const res = await request(app).get('/api/data');
      expect(res.status).toBe(429);
      expect(res.body).toEqual({
        code: 1008,
        message: '请求过于频繁，请稍后再试',
        data: null,
      });
    });
  });
});
