import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { idParams } from '../../lib/schemas.js';
import { authenticate, requireManager } from '../../plugins/auth.js';
import {
  createShiftBody,
  listShiftsQuery,
  myShiftsQuery,
  updateShiftBody,
} from './shifts.schema.js';
import * as service from './shifts.service.js';

export const shiftRoutes: FastifyPluginAsyncZod = async (app) => {
  app.get('/my', { onRequest: authenticate, schema: { querystring: myShiftsQuery } }, (request) =>
    service.listMyShifts(request.db, request.user.id, request.query.from, request.query.to),
  );

  app.get('/', { onRequest: requireManager, schema: { querystring: listShiftsQuery } }, (request) =>
    service.listShifts(request.db, request.query),
  );

  app.post(
    '/',
    { onRequest: requireManager, schema: { body: createShiftBody } },
    async (request, reply) =>
      reply.status(201).send(await service.createShift(request.db, request.body)),
  );

  app.patch(
    '/:id',
    { onRequest: requireManager, schema: { params: idParams, body: updateShiftBody } },
    (request) => service.updateShift(request.db, request.params.id, request.body),
  );
};
