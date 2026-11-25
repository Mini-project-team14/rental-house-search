import INTEGRATION_CONFIG from '../../../../shared/constants/integrationConfig.js';

const serverConfig = {
  nodeEnv: process.env.NODE_ENV || 'development',
  host: process.env.HOST || 'localhost',
  port: Number(process.env.PORT) || 5000,
  apiPrefix: '/api',
  e3CoordinatorPipe: INTEGRATION_CONFIG.e3CoordinatorPipe,
  e3WorkerCount: INTEGRATION_CONFIG.e3WorkerCount,
  e3TimeoutMs: INTEGRATION_CONFIG.e3TimeoutMs,
  e3RetryCount: INTEGRATION_CONFIG.e3RetryCount,
  enableSearchMock: process.env.ENABLE_SEARCH_MOCK === 'true'
};

export default serverConfig;
