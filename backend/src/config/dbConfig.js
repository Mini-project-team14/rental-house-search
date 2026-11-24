/**
 * PostgreSQL database configuration placeholder.
 * Reads credentials strictly from environment variables (no hardcoded secrets).
 * Actual database driver/pool and schema will be added in later steps
 * based on the approved ER diagram.
 */
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME || '',
  user: process.env.DB_USER || '',
  password: process.env.DB_PASSWORD || ''
};

export default dbConfig;
