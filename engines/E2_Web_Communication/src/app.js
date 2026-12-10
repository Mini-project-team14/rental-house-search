import express from 'express';
import serverConfig from './config/serverConfig.js';
import e2Router from './routes/index.js';
import { getHealth } from './controllers/healthController.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

/**
 * Creates and configures the Express application instance for E2 Web Communication.
 *
 * @param {Object} [options={}] - Custom configuration options
 * @returns {import('express').Express}
 */
export function createApp(options = {}) {
  const app = express();

  app.use(express.json({ limit: '1mb' }));

  app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    if (req.method === 'OPTIONS') {
      return res.sendStatus(204);
    }
    next();
  });

  app.get('/health', getHealth);

  const apiPrefix = options.apiPrefix || serverConfig.apiPrefix || '/api';
  app.use(apiPrefix, e2Router);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

const app = createApp();

export { e2Router };
export default app;
