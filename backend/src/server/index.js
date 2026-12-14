import app from './app.js';
import serverConfig from '../config/serverConfig.js';
import './../config/dbConfig.js';
import { ensureE3CoordinatorRunning } from '../../../engines/E2_Web_Communication/src/services/searchService.js';

const { host, port } = serverConfig;

app.listen(port, host, () => {
  console.log(`Backend server running at http://${host}:${port}`);
  console.log(`Health check available at http://${host}:${port}/health`);
  ensureE3CoordinatorRunning();
});
