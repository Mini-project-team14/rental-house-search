import app from './app.js';
import serverConfig from './config/serverConfig.js';
import { closePool } from '../../E1_Persistent_Index_Management/src/config/db.js';
import { ensureE3CoordinatorRunning, stopE3Coordinator } from './services/searchService.js';

const { host, port } = serverConfig;

let server = null;

/**
 * Starts the E2 HTTP server.
 */
export function startServer(customPort = port, customHost = host) {
  return new Promise((resolve) => {
    server = app.listen(customPort, customHost, () => {
      console.log(`[E2] Web Communication Engine running at http://${customHost}:${customPort}`);
      console.log(`[E2] Health check available at http://${customHost}:${customPort}/health`);
      console.log(`[E2] API endpoints mounted at http://${customHost}:${customPort}/api`);
      ensureE3CoordinatorRunning();
      resolve(server);
    });
  });
}

/**
 * Graceful controlled server shutdown.
 */
export async function stopServer() {
  if (server) {
    await new Promise((resolve, reject) => {
      server.close((err) => {
        if (err) return reject(err);
        resolve();
      });
    });
    server = null;
    console.log('[E2] Web Communication Engine stopped gracefully.');
  }

  stopE3Coordinator();

  // Gracefully close shared DB connection pool if initialized
  try {
    await closePool();
  } catch (err) {
    console.error('[E2] Error closing database pool:', err.message);
  }
}

// Controlled process signal handlers
process.on('SIGINT', async () => {
  console.log('\n[E2] Caught SIGINT. Starting graceful shutdown...');
  await stopServer();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n[E2] Caught SIGTERM. Starting graceful shutdown...');
  await stopServer();
  process.exit(0);
});

// Auto-start if executed directly via `node src/server.js`
if (process.argv[1] && process.argv[1].endsWith('server.js')) {
  startServer();
}

export default server;
