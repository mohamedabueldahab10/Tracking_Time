import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import multipart from '@fastify/multipart';
import rateLimit from '@fastify/rate-limit';
import Fastify from 'fastify';
import { serializerCompiler, validatorCompiler } from 'fastify-type-provider-zod';
import { env } from './config/env.js';
import { authRoutes } from './modules/auth/auth.routes.js';
import { breakRoutes } from './modules/breaks/breaks.routes.js';
import { employeeRoutes } from './modules/employees/employees.routes.js';
import { MAX_AVATAR_BYTES } from './modules/employees/employees.schema.js';
import { reportRoutes } from './modules/reports/reports.routes.js';
import { shiftRoutes } from './modules/shifts/shifts.routes.js';
import { timeEntryRoutes } from './modules/time-entries/time-entries.routes.js';
import errorHandler from './plugins/error-handler.js';

export async function buildApp() {
  const app = Fastify({
    logger: env.NODE_ENV === 'test' ? false : { redact: ['req.headers.authorization'] },
  });

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  await app.register(errorHandler);
  await app.register(helmet);
  await app.register(cors, {
    origin: env.DASHBOARD_URL,
    methods: ['GET', 'POST', 'PATCH'],
    exposedHeaders: ['Content-Disposition'],
  });
  await app.register(rateLimit, { max: 300, timeWindow: '1 minute' });
  await app.register(multipart, { limits: { files: 1, fileSize: MAX_AVATAR_BYTES } });

  app.get('/health', async () => ({ status: 'ok' }));

  await app.register(authRoutes, { prefix: '/auth' });
  await app.register(employeeRoutes, { prefix: '/employees' });
  await app.register(shiftRoutes, { prefix: '/shifts' });
  await app.register(timeEntryRoutes, { prefix: '/time-entries' });
  await app.register(breakRoutes, { prefix: '/breaks' });
  await app.register(reportRoutes, { prefix: '/reports' });

  return app;
}
