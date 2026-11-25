import express from 'express';
import serverConfig from '../config/serverConfig.js';
import e2Router from '../../../engines/E2_Web_Communication/src/routes/index.js';
import { errorHandler, notFoundHandler } from '../../../engines/E2_Web_Communication/src/middleware/errorHandler.js';

const app = express();

app.use(express.json({ limit: '1mb' }));

// CORS and security headers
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

/**
 * Step 1 Health-check endpoint to verify the backend server is running.
 */
app.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'rental-house-pg-search-engine-backend',
    environment: serverConfig.nodeEnv,
    timestamp: new Date().toISOString()
  });
});

/**
 * Step 5: Mount E2 Web Communication Engine router under /api
 */
app.use('/api', e2Router);

/**
 * JSON 404 and centralized error-handling middleware
 */
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
