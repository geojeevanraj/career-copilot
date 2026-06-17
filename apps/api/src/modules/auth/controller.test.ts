import { test } from 'node:test';
import assert from 'node:assert';
import fastify from 'fastify';
import { handleRegister, handleLogin } from './controller.js';
import { AuthService } from './service.js';
import { ValidationError, ConflictError, UnauthorizedError } from '../../shared/errors/types.js';

test('Auth Routes & HTTP Controller Handlers', async (t) => {
  const app = fastify();
  
  // Register handlers
  app.post('/register', handleRegister);
  app.post('/login', handleLogin);

  // Setup generic global error handler to format errors cleanly
  app.setErrorHandler((error, request, reply) => {
    if (error.name === 'ZodError') {
      return reply.status(400).send({ success: false, error: 'ValidationError' });
    }
    return reply.status(error.statusCode || 500).send({ success: false, error: error.message });
  });

  await t.test('POST /register - should return 201 and set cookies on success', async (t) => {
    // Stub AuthService.register
    t.mock.method(AuthService, 'register', async () => {
      return {
        accessToken: 'access_tok_123',
        refreshToken: 'refresh_tok_123',
        user: { id: 'user_123', email: 'register@test.com', name: 'Registrant' }
      };
    });

    const response = await app.inject({
      method: 'POST',
      url: '/register',
      payload: {
        email: 'register@test.com',
        password: 'Password123!'
      }
    });

    assert.strictEqual(response.statusCode, 201);
    const body = JSON.parse(response.body);
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.user.email, 'register@test.com');

    // Confirm that cookies are present in response headers
    const setCookie = response.headers['set-cookie'] as string[];
    assert.ok(setCookie, 'Should set cookies');
    assert.ok(Array.isArray(setCookie), 'Should return set-cookie array');
    assert.ok(setCookie.some((c: string) => c.includes('__Host-access_token=access_tok_123')), 'Should set access token cookie');
    assert.ok(setCookie.some((c: string) => c.includes('__Host-refresh_token=refresh_tok_123')), 'Should set refresh token cookie');
    assert.ok(setCookie.some(c => c.includes('HttpOnly')), 'Cookies should be HTTP-only');
    assert.ok(setCookie.some(c => c.includes('Secure')), 'Cookies should be Secure');
    assert.ok(setCookie.some(c => c.includes('SameSite=Lax')), 'Cookies should be SameSite=Lax');
  });

  await t.test('POST /register - should validate registration payloads', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/register',
      payload: {
        email: 'not-an-email',
        password: 'short' // less than 8 chars
      }
    });

    assert.strictEqual(response.statusCode, 400);
    const body = JSON.parse(response.body);
    assert.strictEqual(body.success, false);
  });

  await t.test('POST /login - should return 200 and set cookies on success', async (t) => {
    // Stub AuthService.login
    t.mock.method(AuthService, 'login', async () => {
      return {
        accessToken: 'access_tok_999',
        refreshToken: 'refresh_tok_999',
        user: { id: 'user_999', email: 'login@test.com', name: 'Logger' }
      };
    });

    const response = await app.inject({
      method: 'POST',
      url: '/login',
      payload: {
        email: 'login@test.com',
        password: 'Password123!'
      }
    });

    assert.strictEqual(response.statusCode, 200);
    const body = JSON.parse(response.body);
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.user.email, 'login@test.com');

    // Confirm cookies
    const setCookie = response.headers['set-cookie'] as string[];
    assert.ok(setCookie);
    assert.ok(setCookie.some((c: string) => c.includes('__Host-access_token=access_tok_999')));
    assert.ok(setCookie.some((c: string) => c.includes('__Host-refresh_token=refresh_tok_999')));
  });

  await t.test('POST /login - should handle credentials failures with 401 response', async (t) => {
    // Stub AuthService.login to throw UnauthorizedError
    t.mock.method(AuthService, 'login', async () => {
      throw new UnauthorizedError('Invalid email or password.');
    });

    const response = await app.inject({
      method: 'POST',
      url: '/login',
      payload: {
        email: 'login@test.com',
        password: 'WrongPassword!'
      }
    });

    assert.strictEqual(response.statusCode, 401);
    const body = JSON.parse(response.body);
    assert.strictEqual(body.success, false);
    assert.strictEqual(body.error, 'Invalid email or password.');
  });
});
