import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';

let app: FastifyInstance;
beforeAll(async () => {
  app = await buildApp();
});
afterAll(() => app.close());

const ID = '3f0c8a52-7b0e-4c5e-9d55-0a4c5f0f6a11';

describe('protected routes', () => {
  it.each([
    ['GET', '/auth/me'],
    ['GET', '/shifts/my'],
    ['GET', '/shifts'],
    ['POST', '/shifts'],
    ['PATCH', `/shifts/${ID}`],
    ['POST', '/time-entries/clock-in'],
    ['POST', '/time-entries/clock-out'],
    ['POST', `/time-entries/${ID}/breaks`],
    ['PATCH', `/breaks/${ID}/end`],
    ['GET', '/time-entries/today'],
    ['GET', '/time-entries/my'],
    ['GET', '/time-entries/my/days'],
    ['GET', '/time-entries'],
    ['PATCH', `/time-entries/${ID}`],
    ['PATCH', `/time-entries/${ID}/approve`],
    ['GET', `/time-entries/${ID}/changes`],
    ['GET', '/employees'],
    ['PATCH', `/employees/${ID}`],
    ['POST', '/employees/me/avatar'],
    ['GET', '/reports/dashboard'],
    ['GET', '/reports/board'],
    ['GET', '/reports/summary'],
    ['GET', '/reports/export'],
  ] as const)('%s %s needs a token', async (method, url) => {
    const response = await app.inject({ method, url });
    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({
      statusCode: 401,
      error: 'UNAUTHORIZED',
      message: expect.any(String),
    });
  });

  it('refuses a malformed token', async () => {
    const response = await app.inject({
      url: '/auth/me',
      headers: { authorization: 'Bearer not-a-jwt' },
    });
    expect(response.statusCode).toBe(401);
  });
});

describe('error format', () => {
  it('names the invalid fields', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: { name: '', email: 'nope', password: 'short' },
    });
    expect(response.statusCode).toBe(400);
    const body = response.json();
    expect(Object.keys(body)).toEqual(['statusCode', 'error', 'message']);
    expect(body.error).toBe('VALIDATION_ERROR');
    expect(body.message).toMatch(/name: .*email: .*password: /);
  });

  it('covers unknown routes and broken JSON', async () => {
    expect((await app.inject('/nope')).json()).toMatchObject({ statusCode: 404, error: 'NOT_FOUND' });
    const response = await app.inject({
      method: 'POST',
      url: '/auth/login',
      headers: { 'content-type': 'application/json' },
      payload: '{',
    });
    expect(response.json()).toMatchObject({ statusCode: 400, error: 'BAD_REQUEST' });
  });
});
