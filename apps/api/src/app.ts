import express from 'express';
import helmet from 'helmet';
import type { ErrorRequestHandler } from 'express';
import { readConfig, type AppConfig } from './config.js';

export function createApp(config: AppConfig = readConfig()) {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(express.json({ limit: config.jsonBodyLimit }));

  app.get('/health', (_request, response) => {
    response.json({ status: 'ok', service: 'api', database: config.database });
  });

  app.get('/health/database', (_request, response) => {
    if (config.database === 'not_configured') {
      response.status(503).json({ status: 'unavailable', service: 'database', reason: 'not_configured' });
      return;
    }
    response.status(503).json({ status: 'unavailable', service: 'database', reason: 'connection_not_implemented' });
  });

  app.use((_request, response) => {
    response.status(404).json({ error: 'not_found' });
  });

  const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
    if (error?.type === 'entity.too.large') {
      response.status(413).json({ error: 'payload_too_large' });
      return;
    }
    if (error instanceof SyntaxError && 'body' in error) {
      response.status(400).json({ error: 'invalid_json' });
      return;
    }
    response.status(500).json({ error: 'internal_server_error' });
  };
  app.use(errorHandler);

  return app;
}
