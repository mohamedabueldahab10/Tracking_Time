import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { authenticate } from '../../plugins/auth.js';
import { forgotPasswordBody, loginBody, registerBody } from './auth.schema.js';
import * as service from './auth.service.js';

// Stricter than the global limit, to slow down password guessing.
const limited = { rateLimit: { max: 10, timeWindow: '1 minute' } };

export const authRoutes: FastifyPluginAsyncZod = async (app) => {
  app.post(
    '/register',
    { schema: { body: registerBody }, config: limited },
    async (request, reply) => reply.status(201).send(await service.register(request.body)),
  );

  app.post('/login', { schema: { body: loginBody }, config: limited }, (request) =>
    service.login(request.body),
  );

  app.post(
    '/forgot-password',
    { schema: { body: forgotPasswordBody }, config: limited },
    async (request, reply) => {
      // Same answer in every case, so nobody can test which emails have an account.
      await service
        .sendPasswordReset(request.body.email)
        .catch((error: unknown) => request.log.error(error));
      return reply
        .status(202)
        .send({ message: 'If this email has an account, a reset link is on its way' });
    },
  );

  app.get('/me', { onRequest: authenticate }, (request) =>
    service.getProfile(request.db, request.user),
  );
};
