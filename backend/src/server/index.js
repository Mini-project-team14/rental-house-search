import app from './app.js';
import serverConfig from '../config/serverConfig.js';
import './../config/dbConfig.js';

const { host, port } = serverConfig;

app.listen(port, host, () => {
  console.log(`Backend server running at http://${host}:${port}`);
  console.log(`Health check available at http://${host}:${port}/health`);
});
