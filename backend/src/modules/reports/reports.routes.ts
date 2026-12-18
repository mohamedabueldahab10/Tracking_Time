import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { requireManager } from '../../plugins/auth.js';
import { reportQuery } from './reports.schema.js';
import * as service from './reports.service.js';

export const reportRoutes: FastifyPluginAsyncZod = async (app) => {
  app.addHook('onRequest', requireManager);

  app.get('/dashboard', (request) => service.getDashboard(request.db));

  app.get('/board', (request) => service.getBoard(request.db));

  app.get('/summary', { schema: { querystring: reportQuery } }, (request) =>
    service.getReport(request.db, request.query),
  );

  app.get('/export', { schema: { querystring: reportQuery } }, async (request, reply) => {
    const { fileName, csv } = await service.exportReport(
      request.db,
      request.user.id,
      request.query,
    );
    return reply
      .type('text/csv; charset=utf-8')
      .header('Content-Disposition', `attachment; filename="${fileName}"`)
      .send(csv);
  });
};
