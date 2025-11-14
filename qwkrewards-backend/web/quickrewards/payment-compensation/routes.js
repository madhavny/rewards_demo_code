import express from 'express';
import { getFailedPaymentsList, retryPayment, bulkRetryPayments } from './index.js';
import { verifyToken } from '@shared/middlewares/auth.middleware.js';
import { requireRole } from '@shared/middlewares/role.middleware.js';
import { asyncHandler } from '@shared/helpers/asyncHandler.js';
import { payloadCheck } from '@shared/helpers/commonHandler.js';

const router = express.Router();

/**
 * Get failed payments list (Admin only)
 */
router.post(
  '/getFailedPayments',
  verifyToken,
  requireRole([0, 6]), // Admin roles only
  payloadCheck(getFailedPaymentsList),
  asyncHandler(getFailedPaymentsList)
);

/**
 * Retry a single failed payment (Admin only)
 */
router.post(
  '/retryPayment',
  verifyToken,
  requireRole([0, 6]), // Admin roles only
  payloadCheck(retryPayment),
  asyncHandler(retryPayment)
);

/**
 * Bulk retry failed payments (Admin only)
 */
router.post(
  '/bulkRetryPayments',
  verifyToken,
  requireRole([0, 6]), // Admin roles only
  payloadCheck(bulkRetryPayments),
  asyncHandler(bulkRetryPayments)
);

export default router;
