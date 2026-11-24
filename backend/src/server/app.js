import express from 'express';
import serverConfig from '../config/serverConfig.js';

const app = express();

app.use(express.json());

/**
 * Health-check endpoint to verify the backend server is running.
 */
app.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'rental-house-pg-search-engine-backend',
    environment: serverConfig.nodeEnv,
    timestamp: new Date().toISOString()
  });
});

export default app;
