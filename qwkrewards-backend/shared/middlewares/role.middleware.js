/**
 * ROLE-BASED ACCESS CONTROL MIDDLEWARE
 *
 * Access Levels (from database):
 * 1 = Super Admin (full access)
 * 2 = Admin (limited access)
 * 3 = Senior User (read-only for most features)
 * 4+ = Regular users
 */

import logger from '../utilities/logger.js';

/**
 * Require Admin access (Level 1 or 2)
 */
export const requireAdmin = (req, res, next) => {
  try {
    const { accessLevel, name, username } = req.user;

    if (!accessLevel || accessLevel > 2) {
      logger.warn(`Unauthorized admin access attempt by ${username || 'unknown'}`);
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin privileges required.'
      });
    }

    // User has admin access
    next();
  } catch (error) {
    logger.error('Error in requireAdmin middleware:', error);
    return res.status(500).json({
      success: false,
      message: 'Authorization error'
    });
  }
};

/**
 * Require Super Admin access (Level 1 only)
 */
export const requireSuperAdmin = (req, res, next) => {
  try {
    const { accessLevel, name, username } = req.user;

    if (!accessLevel || accessLevel !== 1) {
      logger.warn(`Unauthorized super admin access attempt by ${username || 'unknown'}`);
      return res.status(403).json({
        success: false,
        message: 'Access denied. Super Admin privileges required.'
      });
    }

    // User has super admin access
    next();
  } catch (error) {
    logger.error('Error in requireSuperAdmin middleware:', error);
    return res.status(500).json({
      success: false,
      message: 'Authorization error'
    });
  }
};

/**
 * Require Senior User or above (Level 1, 2, or 3)
 */
export const requireSeniorUser = (req, res, next) => {
  try {
    const { accessLevel, username } = req.user;

    if (!accessLevel || accessLevel > 3) {
      logger.warn(`Unauthorized senior user access attempt by ${username || 'unknown'}`);
      return res.status(403).json({
        success: false,
        message: 'Access denied. Insufficient privileges.'
      });
    }

    next();
  } catch (error) {
    logger.error('Error in requireSeniorUser middleware:', error);
    return res.status(500).json({
      success: false,
      message: 'Authorization error'
    });
  }
};

/**
 * Check specific permission
 * @param {string} permission - Permission name to check
 */
export const requirePermission = (permission) => {
  return (req, res, next) => {
    try {
      const { accessLevel, permissions } = req.user;

      // Super admin has all permissions
      if (accessLevel === 1) {
        return next();
      }

      // Check if user has specific permission
      if (permissions && permissions.includes(permission)) {
        return next();
      }

      logger.warn(`Permission denied: ${permission} for user ${req.user.username}`);
      return res.status(403).json({
        success: false,
        message: `Access denied. Missing permission: ${permission}`
      });

    } catch (error) {
      logger.error('Error in requirePermission middleware:', error);
      return res.status(500).json({
        success: false,
        message: 'Authorization error'
      });
    }
  };
};

/**
 * Require specific role(s) by type/role ID
 * @param {Array<number>} allowedRoles - Array of allowed role IDs
 */
export const requireRole = (allowedRoles) => {
  return (req, res, next) => {
    try {
      const { type, accessLevel, username } = req.user;

      // Check if user has one of the allowed roles
      // Support both 'type' field (for influencer system) and 'accessLevel' (for admin system)
      const userRole = type !== undefined ? type : accessLevel;

      if (allowedRoles.includes(userRole)) {
        return next();
      }

      logger.warn(`Role access denied for user ${username || 'unknown'}`, {
        requiredRoles: allowedRoles,
        userRole
      });

      return res.status(403).json({
        success: false,
        message: 'Access denied. Insufficient privileges.'
      });

    } catch (error) {
      logger.error('Error in requireRole middleware:', error);
      return res.status(500).json({
        success: false,
        message: 'Authorization error'
      });
    }
  };
};
