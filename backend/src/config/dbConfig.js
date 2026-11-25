/**
 * PostgreSQL database configuration placeholder.
 * Reads credentials strictly from environment variables (no hardcoded secrets).
 * Supports either DATABASE_URL (e.g., Neon cloud PostgreSQL) or individual DB_* fields.
 * Actual database driver/pool queries will be added in later steps.
 */
const dbConfig = {
  connectionString: process.env.DATABASE_URL || '',
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME || '',
  user: process.env.DB_USER || '',
  password: process.env.DB_PASSWORD || '',
  ssl: process.env.DB_SSLMODE === 'require' ? { rejectUnauthorized: false } : false
};

export default dbConfig;
