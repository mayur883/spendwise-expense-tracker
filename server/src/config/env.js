import dotenv from 'dotenv';

dotenv.config();

const isProduction = process.env.NODE_ENV === 'production';

if (isProduction && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET environment variable must be set in production.');
}

if (isProduction && !process.env.MONGO_URI) {
  throw new Error('MONGO_URI environment variable must be set in production.');
}

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction,
  mongoUri: process.env.MONGO_URI?.trim() || '',
  useMemoryDb:
    process.env.USE_MEMORY_DB === 'true' ||
    (!isProduction && !process.env.MONGO_URI?.trim()),
  jwtSecret:
    process.env.JWT_SECRET || 'spendwise-dev-only-secret-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
};
