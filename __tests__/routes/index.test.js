const express = require('express');

describe('Routes Index', () => {
  let app;

  beforeEach(() => {
    jest.resetModules();
    jest.mock('../src/routes/auth.routes', () => {
      const router = express.Router();
      router.post('/register', (req, res) => res.json({ code: 0 }));
      return router;
    });
    jest.mock('../src/routes/user.routes', () => {
      const router = express.Router();
      router.get('/profile', (req, res) => res.json({ code: 0 }));
      return router;
    });
    jest.mock('../src/routes/admin.routes', () => {
      const router = express.Router();
      router.get('/users', (req, res) => res.json({ code: 0 }));
      return router;
    });
    jest.mock('../src/middlewares/rateLimiter', () => ({
      apiLimiter: (req, res, next) => next(),
    }));

    const routes = require('../src/routes');
    app = express();
    app.use(express.json());
    app.use('/api', routes);
  });

  it('should mount auth routes at /api/auth', async () => {
    const supertest = require('supertest');
    const res = await supertest(app).post('/api/auth/register').send({});
    expect(res.status).toBe(200);
    expect(res.body.code).toBe(0);
  });

  it('should mount user routes at /api/user', async () => {
    const supertest = require('supertest');
    const res = await supertest(app).get('/api/user/profile');
    expect(res.status).toBe(200);
    expect(res.body.code).toBe(0);
  });

  it('should mount admin routes at /api/admin', async () => {
    const supertest = require('supertest');
    const res = await supertest(app).get('/api/admin/users');
    expect(res.status).toBe(200);
    expect(res.body.code).toBe(0);
  });

  it('should return health status at /api/health', async () => {
    const supertest = require('supertest');
    const res = await supertest(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('status', 'ok');
    expect(res.body).toHaveProperty('timestamp');
  });
});
