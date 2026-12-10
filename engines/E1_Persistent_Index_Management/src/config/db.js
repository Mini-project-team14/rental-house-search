import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import dbConfig from '../../../../backend/src/config/dbConfig.js';

const { Pool } = pg;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootEnvPath = path.resolve(__dirname, '../../../../.env');

/**
 * Ensure root .env variables are loaded when E1 runs standalone (e.g., tests).
 */
//Persistent indexing is used
function ensureEnvLoaded() {
  if (fs.existsSync(rootEnvPath) && typeof process.loadEnvFile === 'function') {
    if (!process.env.DATABASE_URL && !process.env.DB_HOST) {
      process.loadEnvFile(rootEnvPath);
    }
  }
}

/**
 * Build a pg Pool configuration object from environment variables / shared dbConfig.
 * Never hardcodes credentials.
 */
export function buildPoolConfig(overrides = {}) {
  ensureEnvLoaded();

  const connectionString =
    overrides.connectionString ?? process.env.DATABASE_URL ?? dbConfig.connectionString;

  const useSsl =
    overrides.ssl !== undefined
      ? overrides.ssl
      : process.env.DB_SSLMODE === 'require' || Boolean(dbConfig.ssl);

  if (connectionString) {
    return {
      connectionString,
      ssl: useSsl ? { rejectUnauthorized: false } : false,
      max: overrides.max ?? 10,
      idleTimeoutMillis: overrides.idleTimeoutMillis ?? 30000,
      connectionTimeoutMillis: overrides.connectionTimeoutMillis ?? 10000
    };
  }

  return {
    host: overrides.host ?? process.env.DB_HOST ?? dbConfig.host ?? 'localhost',
    port: overrides.port ?? (Number(process.env.DB_PORT) || dbConfig.port || 5432),
    database: overrides.database ?? process.env.DB_NAME ?? dbConfig.database ?? '',
    user: overrides.user ?? process.env.DB_USER ?? dbConfig.user ?? '',
    password: overrides.password ?? process.env.DB_PASSWORD ?? dbConfig.password ?? '',
    ssl: useSsl ? { rejectUnauthorized: false } : false,
    max: overrides.max ?? 10,
    idleTimeoutMillis: overrides.idleTimeoutMillis ?? 30000,
    connectionTimeoutMillis: overrides.connectionTimeoutMillis ?? 10000
  };
}

let defaultPool = null;

/**
 * Returns the shared PostgreSQL connection pool for E1.
 */
export function getPool() {
  if (!defaultPool) {
    defaultPool = new Pool(buildPoolConfig());
    defaultPool.on('error', (err) => {
      console.error('[E1 DB] Unexpected PostgreSQL pool error:', err.message);
    });
  }
  return defaultPool;
}

/**
 * Execute a parameterized SQL query using the shared pool or an optional transaction client.
 */
export async function query(text, params = [], client = null) {
  const executor = client ?? getPool();
  return executor.query(text, params);
}

/**
 * Execute multiple operations inside a PostgreSQL transaction (BEGIN / COMMIT / ROLLBACK).
 * Always releases the client back to the pool.
 */
export async function withTransaction(callback, customPool = null) {
  const pool = customPool ?? getPool();
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch (rollbackError) {
      console.error('[E1 DB] Rollback failed:', rollbackError.message);
    }
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Close the shared connection pool gracefully.
 */
export async function closePool() {
  if (defaultPool) {
    await defaultPool.end();
    defaultPool = null;
  }
}

export { Pool };
