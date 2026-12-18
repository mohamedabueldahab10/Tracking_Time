import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { unwrap } from '../../lib/errors.js';
import { idParams } from '../../lib/schemas.js';
import { authenticate } from '../../plugins/auth.js';
import { getEntry } from '../time-entries/time-entries.service.js';

export const breakRoutes: FastifyPluginAsyncZod = async (app) => {
  app.patch(
    '/:id/end',
    { onRequest: authenticate, schema: { params: idParams } },
    async (request) => {
      const ended = unwrap(await request.db.rpc('end_break', { p_break_id: request.params.id }));
      return getEntry(request.db, ended.time_entry_id);
    },
  );
};
