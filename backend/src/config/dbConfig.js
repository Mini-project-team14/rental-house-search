/**
 * PostgreSQL database configuration.
 * Reads credentials from environment variables (DATABASE_URL or DB_* fields).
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
