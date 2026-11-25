import serverConfig from '../config/serverConfig.js';
import { successResponse } from '../utils/responseFormatter.js';

/**
 * Health check controller for E2 Web Communication Engine.
 */
export function getHealth(_req, res) {
  return successResponse(
    res,
    {
      status: 'healthy',
      engine: 'E2_Web_Communication',
      owner: 'Nivrutti Patil',
      environment: serverConfig.nodeEnv,
      timestamp: new Date().toISOString()
    },
    'E2 Web Communication Engine is active and running.'
  );
}
