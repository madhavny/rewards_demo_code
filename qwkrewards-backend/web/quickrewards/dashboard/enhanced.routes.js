import express from 'express';
import {
  getDashboardOverview,
  getUserManagement,
  getPaymentMonitoring,
  getAnalytics,
  getSystemHealth,
  updateUserStatus,
  getQRCodeManagement
} from './enhanced.js';
import { verifyToken } from '@shared/middlewares/auth.middleware.js';
import { asyncHandler } from '@shared/helpers/asyncHandler.js';
import { requireAdmin, requireSuperAdmin } from '@shared/middlewares/role.middleware.js';

const router = express.Router();

/**
 * DASHBOARD ROUTES
 * All routes require authentication
 * Some routes require specific admin levels
 */

// Main dashboard overview - All admins
router.get(
  '/admin/dashboard/overview',
  verifyToken,
  requireAdmin,
  asyncHandler(getDashboardOverview)
);

// User management - All admins can view, Super Admin can edit
router.get(
  '/admin/users',
  verifyToken,
  requireAdmin,
  asyncHandler(getUserManagement)
);

router.patch(
  '/admin/users/:userId/status',
  verifyToken,
  requireSuperAdmin,
  asyncHandler(updateUserStatus)
);

// Payment monitoring - All admins
router.get(
  '/admin/payments',
  verifyToken,
  requireAdmin,
  asyncHandler(getPaymentMonitoring)
);

// Analytics - All admins
router.get(
  '/admin/analytics',
  verifyToken,
  requireAdmin,
  asyncHandler(getAnalytics)
);

// System health - Super Admin only
router.get(
  '/admin/system/health',
  verifyToken,
  requireSuperAdmin,
  asyncHandler(getSystemHealth)
);

// QR Code management - All admins
router.get(
  '/admin/qrcodes',
  verifyToken,
  requireAdmin,
  asyncHandler(getQRCodeManagement)
);

export default router;
