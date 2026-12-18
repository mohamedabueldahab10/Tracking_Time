import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { idParams } from '../../lib/schemas.js';
import { authenticate, requireManager } from '../../plugins/auth.js';
import {
  correctEntryBody,
  listEntriesQuery,
  myDaysQuery,
  myEntriesQuery,
} from './time-entries.schema.js';
import * as service from './time-entries.service.js';

export const timeEntryRoutes: FastifyPluginAsyncZod = async (app) => {
  // Employee -----------------------------------------------------------------
  app.post('/clock-in', { onRequest: authenticate }, async (request, reply) =>
    reply.status(201).send(await service.clockIn(request.db)),
  );

  app.post('/clock-out', { onRequest: authenticate }, (request) => service.clockOut(request.db));

  app.post(
    '/:id/breaks',
    { onRequest: authenticate, schema: { params: idParams } },
    async (request, reply) =>
      reply.status(201).send(await service.startBreak(request.db, request.params.id)),
  );

  app.get('/today', { onRequest: authenticate }, (request) =>
    service.getToday(request.db, request.user.id),
  );

  app.get('/my', { onRequest: authenticate, schema: { querystring: myEntriesQuery } }, (request) =>
    service.listMyEntries(request.db, request.user.id, request.query),
  );

  app.get(
    '/my/days',
    { onRequest: authenticate, schema: { querystring: myDaysQuery } },
    (request) => service.listMyDays(request.db, request.query.from, request.query.to),
  );

  // Manager -----------------------------------------------------------------
  app.get('/', { onRequest: requireManager, schema: { querystring: listEntriesQuery } }, (request) =>
    service.listEntries(request.db, request.query),
  );

  app.patch(
    '/:id',
    { onRequest: requireManager, schema: { params: idParams, body: correctEntryBody } },
    (request) => service.correctEntry(request.db, request.params.id, request.body),
  );

  app.patch(
    '/:id/approve',
    { onRequest: requireManager, schema: { params: idParams } },
    (request) => service.approveEntry(request.db, request.params.id),
  );

  app.get(
    '/:id/changes',
    { onRequest: requireManager, schema: { params: idParams } },
    (request) => service.listChanges(request.db, request.params.id),
  );
};
