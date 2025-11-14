import { createClient } from 'redis';
import 'dotenv/config';
import logger from '../utilities/logger.js';

// Redis configuration with authentication support
const redisConfig = {
  url: process.env.REDIS_URL || 'redis://localhost:6379',
  socket: {
    reconnectStrategy: (retries) => {
      if (retries > 10) {
        logger.error('Redis reconnection failed after 10 attempts');
        return new Error('Redis max retries reached');
      }
      return Math.min(retries * 100, 3000); // Exponential backoff, max 3 seconds
    }
  }
};

// Add password if provided
if (process.env.REDIS_PASSWORD) {
  redisConfig.password = process.env.REDIS_PASSWORD;
}

const redisClient = createClient(redisConfig);

redisClient.on('error', (err) => logger.error('Redis error:', { error: err.message }));

(async () => {
  try {
    await redisClient.connect();
    logger.info('Redis client connected');
  } catch (err) {
    logger.error('Redis connection failed:', { error: err.message });
  }
})();

export default redisClient;
