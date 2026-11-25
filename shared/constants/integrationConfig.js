import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '../..');
const rootEnvPath = path.join(projectRoot, '.env');

if (fs.existsSync(rootEnvPath) && typeof process.loadEnvFile === 'function') {
  if (!process.env.DATABASE_URL && !process.env.PORT && !process.env.E3_COORDINATOR_PIPE) {
    try {
      process.loadEnvFile(rootEnvPath);
    } catch {
      // Ignore if .env cannot be read
    }
  }
}

export const INTEGRATION_CONFIG = {
  projectRoot,
  e3CoordinatorPipe: process.env.E3_COORDINATOR_PIPE || '\\\\.\\pipe\\e3_coordinator',
  e3WorkerCount: Math.max(1, Number(process.env.E3_WORKER_COUNT) || 2),
  e3TimeoutMs: Number(process.env.E3_TIMEOUT_MS) || 5000,
  e3RetryCount: 0, // Approved: no automatic retry
  e3ExecutablePath:
    process.env.E3_EXECUTABLE_PATH ||
    path.join(projectRoot, 'engines', 'E3_Multiprocess_Search', 'build', 'e3_coordinator.exe'),
  e4WorkerRunnerPath:
    process.env.E4_RUNNER_PATH ||
    path.join(projectRoot, 'engines', 'E4_Search_and_Ranking', 'src', 'workerRunner.js'),
  mingwBinPath: process.env.MINGW_BIN_PATH || 'C:\\mingw64\\bin'
};

export default INTEGRATION_CONFIG;
