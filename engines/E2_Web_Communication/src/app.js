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

  // 1. Configure JSON request parsing with standard limits
  app.use(express.json({ limit: '1mb' }));

  // 2. Configure basic CORS and security headers without heavy external dependencies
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

  // 3. Root health-check endpoint
  app.get('/health', getHealth);

  // 4. Register E2 API routes under /api
  const apiPrefix = options.apiPrefix || serverConfig.apiPrefix || '/api';
  app.use(apiPrefix, e2Router);

  // 5. 404 handler for undefined routes
  app.use(notFoundHandler);

  // 6. Centralized error-handling middleware
  app.use(errorHandler);

  return app;
}

const app = createApp();

export { e2Router };
export default app;
