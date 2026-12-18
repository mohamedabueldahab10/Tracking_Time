import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { AppError } from '../../lib/errors.js';
import { idParams } from '../../lib/schemas.js';
import { authenticate, requireManager } from '../../plugins/auth.js';
import { updateEmployeeBody } from './employees.schema.js';
import * as service from './employees.service.js';

export const employeeRoutes: FastifyPluginAsyncZod = async (app) => {
  app.get('/', { onRequest: requireManager }, (request) => service.listEmployees(request.db));

  app.patch(
    '/:id',
    { onRequest: requireManager, schema: { params: idParams, body: updateEmployeeBody } },
    (request) => service.updateEmployee(request.db, request.params.id, request.body),
  );

  app.post('/me/avatar', { onRequest: authenticate }, async (request, reply) => {
    const upload = await request.file();
    if (!upload) throw new AppError(400, 'IMAGE_REQUIRED', 'Attach an image');
    const file = await upload.toBuffer();
    return reply.status(201).send(await service.saveAvatar(request.db, request.user.id, file));
  });
};
