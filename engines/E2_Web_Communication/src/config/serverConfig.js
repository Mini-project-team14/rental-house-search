import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootEnvPath = path.resolve(__dirname, '../../../../.env');

// Load root .env if present using Node.js built-in env loader
if (fs.existsSync(rootEnvPath) && typeof process.loadEnvFile === 'function') {
  if (!process.env.DATABASE_URL && !process.env.PORT) {
    try {
      process.loadEnvFile(rootEnvPath);
    } catch {
      // Ignore if cannot read
    }
  }
}

const serverConfig = {
  nodeEnv: process.env.NODE_ENV || 'development',
  host: process.env.HOST || 'localhost',
  port: Number(process.env.PORT) || 5000,
  apiPrefix: '/api',
  e3SearchHost: process.env.E3_SEARCH_HOST || 'localhost',
  e3SearchPort: Number(process.env.E3_SEARCH_PORT) || 6000,
  enableSearchMock: process.env.ENABLE_SEARCH_MOCK === 'true' || process.env.NODE_ENV === 'test'
};

export default serverConfig;
