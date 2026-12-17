// server/src/config/index.js
const dotenv = require('dotenv');
const path = require('path');

// Load environment variables from .env
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const config = {
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '5000', 10),
  databaseUrl:
    process.env.DATABASE_URL ||
    'postgresql://campusx_user:campusx_password@localhost:5432/campusx_db?schema=public',
  corsOrigins: process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(',').map((origin) => origin.trim())
    : ['http://localhost:5173', 'http://localhost:3000'],
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10), // 15 minutes
    max: parseInt(process.env.RATE_LIMIT_MAX || '100', 10),
    authWindowMs: parseInt(process.env.AUTH_RATE_LIMIT_WINDOW_MS || '900000', 10),
    authMax: parseInt(process.env.AUTH_RATE_LIMIT_MAX || '20', 10),
    uploadWindowMs: parseInt(process.env.UPLOAD_RATE_LIMIT_WINDOW_MS || '900000', 10),
    uploadMax: parseInt(process.env.UPLOAD_RATE_LIMIT_MAX || '30', 10),
  },
  bodyLimit: process.env.BODY_LIMIT || '10mb',
  logLevel: process.env.LOG_LEVEL || (process.env.NODE_ENV === 'test' ? 'silent' : 'info'),
  jwt: {
    accessSecret:
      process.env.JWT_ACCESS_SECRET ||
      (process.env.NODE_ENV === 'test' ? 'campusx-test-access-secret' : 'campusx-dev-access-secret'),
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
    refreshExpiresDays: parseInt(process.env.JWT_REFRESH_EXPIRES_DAYS || '7', 10),
  },
  bcryptRounds: parseInt(process.env.BCRYPT_ROUNDS || '12', 10),
  verification: {
    allowedDomains: (process.env.ALLOWED_COLLEGE_DOMAINS || 'chitkara.edu.in')
      .split(',')
      .map((d) => d.trim().toLowerCase())
      .filter(Boolean),
    otpExpiryMinutes: parseInt(process.env.OTP_EXPIRY_MINUTES || '10', 10),
  },
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.EMAIL_FROM || 'CampusX <noreply@campusx.edu>',
  },
  listings: {
    expiryDays: parseInt(process.env.LISTING_EXPIRY_DAYS || '60', 10),
  },
  cron: {
    enabled: process.env.ENABLE_CRON !== 'false' && process.env.NODE_ENV !== 'test',
  },
  storage: {
    endpoint: process.env.STORAGE_ENDPOINT || 'http://localhost:9000',
    publicEndpoint: process.env.STORAGE_PUBLIC_ENDPOINT || '',
    region: process.env.STORAGE_REGION || 'us-east-1',
    bucket: process.env.STORAGE_BUCKET || 'campusx-media',
    accessKey: process.env.STORAGE_ACCESS_KEY || '',
    secretKey: process.env.STORAGE_SECRET_KEY || '',
    forcePathStyle: process.env.STORAGE_FORCE_PATH_STYLE === 'true',
    cdnBaseUrl: (process.env.CDN_BASE_URL || '').replace(/\/+$/, ''),
    signedUrlExpirySeconds: parseInt(process.env.SIGNED_URL_EXPIRY_SECONDS || '900', 10),
  },
  redis: {
    url:
      process.env.REDIS_URL ||
      (process.env.REDIS_PASSWORD
        ? `redis://:${encodeURIComponent(process.env.REDIS_PASSWORD)}@127.0.0.1:6379`
        : 'redis://127.0.0.1:6379'),
    password: process.env.REDIS_PASSWORD || '',
  },
  cache: {
    defaultTtlSeconds: parseInt(process.env.CACHE_DEFAULT_TTL_SECONDS || '60', 10),
    authTtlSeconds: parseInt(process.env.AUTH_CACHE_TTL_SECONDS || '60', 10),
    categoriesTtlSeconds: parseInt(process.env.CATEGORIES_CACHE_TTL_SECONDS || '3600', 10),
    popularTtlSeconds: parseInt(process.env.POPULAR_CACHE_TTL_SECONDS || '300', 10),
    suggestTtlSeconds: parseInt(process.env.SUGGEST_CACHE_TTL_SECONDS || '60', 10),
    productDetailTtlSeconds: parseInt(process.env.PRODUCT_DETAIL_CACHE_TTL_SECONDS || '30', 10),
  },
  ai: {
    enabled: process.env.ENABLE_AI === 'true',
    serviceUrl: (process.env.AI_SERVICE_URL || 'http://localhost:8000').replace(/\/+$/, ''),
    token: process.env.AI_SERVICE_TOKEN || '',
    // Longer than the ai-service's own provider timeout, so it answers null before we give up.
    timeoutMs: parseInt(process.env.AI_TIMEOUT_MS || '12000', 10),
  },
  kafka: {
    // Off by default: with it off nothing here runs and the marketplace behaves exactly as before.
    enabled: process.env.ENABLE_KAFKA === 'true',
    brokers: (process.env.KAFKA_BROKERS || 'localhost:9092').split(',').map((b) => b.trim()).filter(Boolean),
    clientId: process.env.KAFKA_CLIENT_ID || 'campusx-server',
    groupId: process.env.KAFKA_GROUP_ID || 'campusx-audit',
  },
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID || '',
    autoVerifyCollege: process.env.GOOGLE_AUTO_VERIFY_COLLEGE !== 'false',
  },
};

// A missing secret would fall back to a public dev string anyone could sign tokens with.
if (config.env === 'production' && !process.env.JWT_ACCESS_SECRET) {
  throw new Error('JWT_ACCESS_SECRET must be set in production.');
}

// The ai-service refuses calls without the shared token outside development.
if (config.env === 'production' && config.ai.enabled && !config.ai.token) {
  throw new Error('AI_SERVICE_TOKEN must be set when ENABLE_AI=true in production.');
}

module.exports = config;
