import crypto from "crypto";
import logger from '@shared/utilities/logger.js';
import { performance } from 'perf_hooks';

/**
 * API-level logging middleware
 * Logs all incoming requests, responses, and performance metrics
 */
export const apiLogger = (req, res, next) => {
  const startTime = performance.now();
  const requestId = req.id || generateRequestId();

  // Attach request ID to the request object
  req.requestId = requestId;

  // Log incoming request
  const requestLog = {
    requestId,
    method: req.method,
    path: req.path,
    url: req.originalUrl,
    query: req.query,
    ip: req.ip || req.connection?.remoteAddress,
    userAgent: req.headers['user-agent'],
    userId: req.user?.id || 'anonymous',
    timestamp: new Date().toISOString()
  };

  // Include body for non-GET requests, but sanitize sensitive fields
  if (req.method !== 'GET') {
    requestLog.body = sanitizeSensitiveData(req.body);
  }

  logger.info('API Request', requestLog);

  // Capture response
  const originalSend = res.send;
  const originalJson = res.json;

  res.send = function (data) {
    res.send = originalSend;
    logResponse(data);
    return originalSend.call(this, data);
  };

  res.json = function (data) {
    res.json = originalJson;
    logResponse(data);
    return originalJson.call(this, data);
  };

  function logResponse(responseBody) {
    const endTime = performance.now();
    const duration = (endTime - startTime).toFixed(2);

    const responseLog = {
      requestId,
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      duration: `${duration}ms`,
      userId: req.user?.id || 'anonymous',
      timestamp: new Date().toISOString()
    };

    // Log response body for errors or based on status code
    if (res.statusCode >= 400) {
      responseLog.responseBody = sanitizeSensitiveData(responseBody);
    }

    // Determine log level based on status code
    if (res.statusCode >= 500) {
      logger.error('API Response', responseLog);
    } else if (res.statusCode >= 400) {
      logger.warn('API Response', responseLog);
    } else {
      logger.info('API Response', responseLog);
    }
  }

  // Handle errors during request processing
  res.on('error', (error) => {
    logger.error('Response Error', {
      requestId,
      method: req.method,
      path: req.path,
      error: error.message,
      stack: error.stack
    });
  });

  next();
};

/**
 * Detailed API logging with request/response body
 * Use this for debugging purposes only
 */
export const detailedApiLogger = (req, res, next) => {
  const startTime = performance.now();
  const requestId = req.id || generateRequestId();

  req.requestId = requestId;

  // Log comprehensive request details
  const requestLog = {
    requestId,
    method: req.method,
    path: req.path,
    url: req.originalUrl,
    query: req.query,
    headers: sanitizeHeaders(req.headers),
    body: sanitizeSensitiveData(req.body),
    ip: req.ip || req.connection?.remoteAddress,
    userAgent: req.headers['user-agent'],
    userId: req.user?.id || 'anonymous',
    timestamp: new Date().toISOString()
  };

  logger.debug('Detailed API Request', requestLog);

  // Capture response
  const originalSend = res.send;
  const originalJson = res.json;

  res.send = function (data) {
    res.send = originalSend;
    logResponse(data);
    return originalSend.call(this, data);
  };

  res.json = function (data) {
    res.json = originalJson;
    logResponse(data);
    return originalJson.call(this, data);
  };

  function logResponse(responseBody) {
    const endTime = performance.now();
    const duration = (endTime - startTime).toFixed(2);

    const responseLog = {
      requestId,
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      duration: `${duration}ms`,
      headers: sanitizeHeaders(res.getHeaders()),
      responseBody: sanitizeSensitiveData(responseBody),
      userId: req.user?.id || 'anonymous',
      timestamp: new Date().toISOString()
    };

    logger.debug('Detailed API Response', responseLog);
  }

  next();
};

/**
 * Performance monitoring middleware
 * Tracks slow API calls and logs performance metrics
 */
export const performanceLogger = (slowThresholdMs = 1000) => {
  return (req, res, next) => {
    const startTime = performance.now();
    const requestId = req.requestId || generateRequestId();

    res.on('finish', () => {
      const endTime = performance.now();
      const duration = endTime - startTime;

      if (duration > slowThresholdMs) {
        logger.warn('Slow API Request', {
          requestId,
          method: req.method,
          path: req.path,
          duration: `${duration.toFixed(2)}ms`,
          threshold: `${slowThresholdMs}ms`,
          userId: req.user?.id || 'anonymous',
          statusCode: res.statusCode
        });
      }
    });

    next();
  };
};

/**
 * Security event logger
 * Logs security-relevant events like authentication failures, unauthorized access
 */
export const securityLogger = (req, res, next) => {
  const originalJson = res.json;
  const originalSend = res.send;

  const logSecurityEvent = (data) => {
    // Log failed authentication attempts
    if (res.statusCode === 401 || res.statusCode === 403) {
      logger.warn('Security Event: Unauthorized Access', {
        requestId: req.requestId,
        method: req.method,
        path: req.path,
        statusCode: res.statusCode,
        ip: req.ip,
        userAgent: req.headers['user-agent'],
        userId: req.user?.id || 'anonymous',
        timestamp: new Date().toISOString()
      });
    }

    // Log suspicious patterns (e.g., SQL injection attempts, XSS)
    if (detectSuspiciousPattern(req)) {
      logger.error('Security Event: Suspicious Pattern Detected', {
        requestId: req.requestId,
        method: req.method,
        path: req.path,
        query: req.query,
        ip: req.ip,
        userAgent: req.headers['user-agent'],
        timestamp: new Date().toISOString()
      });
    }
  };

  res.json = function (data) {
    res.json = originalJson;
    logSecurityEvent(data);
    return originalJson.call(this, data);
  };

  res.send = function (data) {
    res.send = originalSend;
    logSecurityEvent(data);
    return originalSend.call(this, data);
  };

  next();
};

/**
 * Helper functions
 */

function generateRequestId() {
  return `${Date.now()}${crypto.randomBytes(6).toString("hex")}`;
}

function sanitizeSensitiveData(data) {
  if (!data) return data;

  const sensitiveFields = [
    'password',
    'token',
    'authorization',
    'secret',
    'apiKey',
    'creditCard',
    'ssn',
    'pin'
  ];

  // Handle strings (might be JSON)
  if (typeof data === 'string') {
    try {
      data = JSON.parse(data);
    } catch {
      return '[Data]';
    }
  }

  // Handle objects
  if (typeof data === 'object' && data !== null) {
    const sanitized = Array.isArray(data) ? [...data] : { ...data };

    for (const key in sanitized) {
      const lowerKey = key.toLowerCase();
      if (sensitiveFields.some(field => lowerKey.includes(field))) {
        sanitized[key] = '[REDACTED]';
      } else if (typeof sanitized[key] === 'object' && sanitized[key] !== null) {
        sanitized[key] = sanitizeSensitiveData(sanitized[key]);
      }
    }

    return sanitized;
  }

  return data;
}

function sanitizeHeaders(headers) {
  const sanitized = { ...headers };
  const sensitiveHeaders = ['authorization', 'cookie', 'x-api-key', 'x-auth-token'];

  for (const header of sensitiveHeaders) {
    if (sanitized[header]) {
      sanitized[header] = '[REDACTED]';
    }
  }

  return sanitized;
}

function detectSuspiciousPattern(req) {
  const suspiciousPatterns = [
    /(\bselect\b.*\bfrom\b|\bunion\b.*\bselect\b|\binsert\b.*\binto\b|\bdelete\b.*\bfrom\b)/i,
    /(<script|javascript:|onerror=|onload=)/i,
    /(\.\.\/|\.\.\\)/,
    /(\bor\b\s+\d+=\d+|\band\b\s+\d+=\d+)/i
  ];

  const checkString = (str) => {
    if (typeof str !== 'string') return false;
    return suspiciousPatterns.some(pattern => pattern.test(str));
  };

  // Check URL parameters
  for (const value of Object.values(req.query || {})) {
    if (checkString(value)) return true;
  }

  // Check body
  const checkObject = (obj) => {
    if (!obj || typeof obj !== 'object') return false;

    for (const value of Object.values(obj)) {
      if (checkString(value)) return true;
      if (typeof value === 'object' && checkObject(value)) return true;
    }
    return false;
  };

  return checkObject(req.body);
}

export default apiLogger;
