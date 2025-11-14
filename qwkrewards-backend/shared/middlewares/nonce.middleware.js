import redisClient from '@shared/config/redis.js';
import crypto from 'crypto';
import logger from '@shared/utilities/logger.js';

/**
 * Nonce validation middleware for preventing replay attacks
 * Validates that each request includes a unique nonce that hasn't been used before
 */
export const validateNonce = async (req, res, next) => {
  try {
    const nonce = req.headers['x-nonce'] || req.body?.nonce;

    if (!nonce) {
      logger.warn('Request rejected: Missing nonce', {
        path: req.path,
        method: req.method,
        ip: req.ip
      });
      return res.status(400).json({
        success: false,
        message: 'Nonce is required for this request'
      });
    }

    // Validate nonce format (should be a hex string of appropriate length)
    if (typeof nonce !== 'string' || !/^[a-f0-9]{32,128}$/i.test(nonce)) {
      logger.warn('Request rejected: Invalid nonce format', {
        path: req.path,
        method: req.method,
        ip: req.ip,
        nonce: nonce.substring(0, 16) + '...'
      });
      return res.status(400).json({
        success: false,
        message: 'Invalid nonce format'
      });
    }

    // Check if nonce has been used before
    const nonceKey = `nonce:${nonce}`;
    const exists = await redisClient.get(nonceKey);

    if (exists) {
      logger.warn('Request rejected: Nonce replay detected', {
        path: req.path,
        method: req.method,
        ip: req.ip,
        nonce: nonce.substring(0, 16) + '...'
      });
      return res.status(403).json({
        success: false,
        message: 'Invalid nonce: Already used'
      });
    }

    // Store nonce with expiration (15 minutes)
    const expirySeconds = 15 * 60;
    await redisClient.setex(nonceKey, expirySeconds, Date.now().toString());

    logger.debug('Nonce validated successfully', {
      path: req.path,
      method: req.method,
      nonce: nonce.substring(0, 16) + '...'
    });

    next();
  } catch (error) {
    logger.error('Nonce validation error', {
      error: error.message,
      stack: error.stack,
      path: req.path,
      method: req.method
    });
    return res.status(500).json({
      success: false,
      message: 'Error validating nonce'
    });
  }
};

/**
 * Generate a cryptographically secure nonce
 * This is a utility function for clients to generate valid nonces
 */
export const generateNonce = () => {
  return crypto.randomBytes(32).toString('hex');
};

/**
 * Optional: Nonce validation with timestamp to prevent old requests
 */
export const validateNonceWithTimestamp = async (req, res, next) => {
  try {
    const nonce = req.headers['x-nonce'] || req.body?.nonce;
    const timestamp = req.headers['x-timestamp'] || req.body?.timestamp;

    if (!nonce || !timestamp) {
      logger.warn('Request rejected: Missing nonce or timestamp', {
        path: req.path,
        method: req.method,
        ip: req.ip
      });
      return res.status(400).json({
        success: false,
        message: 'Nonce and timestamp are required'
      });
    }

    // Validate timestamp is within acceptable window (5 minutes)
    const requestTime = parseInt(timestamp);
    const currentTime = Date.now();
    const timeDiff = Math.abs(currentTime - requestTime);
    const maxTimeDiff = 5 * 60 * 1000; // 5 minutes in milliseconds

    if (timeDiff > maxTimeDiff) {
      logger.warn('Request rejected: Timestamp out of acceptable window', {
        path: req.path,
        method: req.method,
        ip: req.ip,
        timeDiff: timeDiff / 1000 + 's'
      });
      return res.status(403).json({
        success: false,
        message: 'Request timestamp is too old'
      });
    }

    // Validate nonce format
    if (typeof nonce !== 'string' || !/^[a-f0-9]{32,128}$/i.test(nonce)) {
      logger.warn('Request rejected: Invalid nonce format', {
        path: req.path,
        method: req.method,
        ip: req.ip
      });
      return res.status(400).json({
        success: false,
        message: 'Invalid nonce format'
      });
    }

    // Check if nonce has been used
    const nonceKey = `nonce:${nonce}`;
    const exists = await redisClient.get(nonceKey);

    if (exists) {
      logger.warn('Request rejected: Nonce replay detected', {
        path: req.path,
        method: req.method,
        ip: req.ip,
        nonce: nonce.substring(0, 16) + '...'
      });
      return res.status(403).json({
        success: false,
        message: 'Invalid nonce: Already used'
      });
    }

    // Store nonce with expiration
    const expirySeconds = 15 * 60;
    await redisClient.setex(nonceKey, expirySeconds, timestamp);

    logger.debug('Nonce and timestamp validated successfully', {
      path: req.path,
      method: req.method,
      nonce: nonce.substring(0, 16) + '...'
    });

    next();
  } catch (error) {
    logger.error('Nonce validation error', {
      error: error.message,
      stack: error.stack,
      path: req.path,
      method: req.method
    });
    return res.status(500).json({
      success: false,
      message: 'Error validating nonce'
    });
  }
};
