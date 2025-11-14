/**
 * ENHANCED AUTH MIDDLEWARE - Backward Compatible
 *
 * Adds HttpOnly cookie support while maintaining existing Bearer token auth
 *
 * Migration path:
 * 1. Deploy this alongside existing auth.middleware.js
 * 2. Update routes to use this new middleware
 * 3. Update frontend to handle cookies
 * 4. Remove old middleware after migration complete
 */

import jwt from 'jsonwebtoken';
import redisClient from '@shared/config/redis.js';
import logger from '@shared/utilities/logger.js';
import dotenv from 'dotenv';

dotenv.config();

/**
 * Verify token from EITHER cookie OR header (backward compatible)
 */
export const verifyTokenEnhanced = async (req, res, next) => {
  try {
    let token = null;

    // Try to get token from HttpOnly cookie first (new way)
    if (req.cookies && req.cookies.auth_token) {
      token = req.cookies.auth_token;
      logger.debug('Token from cookie');
    }
    // Fallback to Authorization header (old way - for backward compatibility)
    else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
      logger.debug('Token from header');
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authorization token missing'
      });
    }

    // Verify JWT
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Check Redis
    const exists = await redisClient.get(`jwt:${token}`);

    if (!exists || exists === 'Invalid') {
      return res.status(401).json({
        success: false,
        message: 'Token expired or invalidated'
      });
    }

    req.user = decoded.data;
    req.token = token; // Store for potential logout
    next();

  } catch (err) {
    logger.error('Auth error:', err.message);
    return res.status(401).json({
      success: false,
      message: 'Unauthorized: Invalid token'
    });
  }
};

/**
 * Set secure HttpOnly cookie
 */
export const setAuthCookie = (res, token) => {
  const isProduction = process.env.NODE_ENV === 'production';

  res.cookie('auth_token', token, {
    httpOnly: true,           // Cannot be accessed via JavaScript
    secure: isProduction,     // HTTPS only in production
    sameSite: 'strict',       // CSRF protection
    maxAge: 3600000,          // 1 hour
    path: '/'
  });

  return res;
};

/**
 * Clear auth cookie on logout
 */
export const clearAuthCookie = (res) => {
  res.clearCookie('auth_token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/'
  });

  return res;
};
