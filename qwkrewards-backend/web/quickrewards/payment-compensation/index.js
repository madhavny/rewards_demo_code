import { retryFailedPayment, getFailedPayments, bulkRetryFailedPayments } from '@shared/services/paymentCompensation.service.js';
import logger from '@shared/utilities/logger.js';

/**
 * Get list of failed payments for admin review
 */
export const getFailedPaymentsList = async (req, res, next) => {
  try {
    const { limit = 50, offset = 0, userId = null } = req.body;

    const result = await getFailedPayments({
      limit: parseInt(limit),
      offset: parseInt(offset),
      userId: userId ? parseInt(userId) : null
    });

    if (result.success) {
      return res.status(200).json({
        success: true,
        message: 'Failed payments retrieved successfully',
        data: result.data,
        pagination: {
          total: result.total,
          limit: result.limit,
          offset: result.offset
        }
      });
    } else {
      return res.status(500).json({
        success: false,
        message: result.message
      });
    }
  } catch (error) {
    logger.error('Error in getFailedPaymentsList', {
      error: error.message,
      stack: error.stack
    });
    return next(error);
  }
};

/**
 * Retry a single failed payment
 */
export const retryPayment = async (req, res, next) => {
  try {
    const { ledgerId } = req.body;
    const adminUser = req.user;

    if (!ledgerId) {
      return res.status(400).json({
        success: false,
        message: 'Ledger ID is required'
      });
    }

    logger.info('Admin initiating payment retry', {
      adminId: adminUser.id,
      adminName: adminUser.name,
      ledgerId
    });

    const result = await retryFailedPayment(parseInt(ledgerId));

    if (result.success) {
      return res.status(200).json({
        success: true,
        message: result.message,
        transactionId: result.transactionId
      });
    } else {
      return res.status(400).json({
        success: false,
        message: result.message
      });
    }
  } catch (error) {
    logger.error('Error in retryPayment', {
      error: error.message,
      stack: error.stack
    });
    return next(error);
  }
};

/**
 * Bulk retry multiple failed payments
 */
export const bulkRetryPayments = async (req, res, next) => {
  try {
    const { ledgerIds } = req.body;
    const adminUser = req.user;

    if (!ledgerIds || !Array.isArray(ledgerIds) || ledgerIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Ledger IDs array is required'
      });
    }

    if (ledgerIds.length > 100) {
      return res.status(400).json({
        success: false,
        message: 'Cannot retry more than 100 payments at once'
      });
    }

    logger.info('Admin initiating bulk payment retry', {
      adminId: adminUser.id,
      adminName: adminUser.name,
      count: ledgerIds.length
    });

    const results = await bulkRetryFailedPayments(ledgerIds.map(id => parseInt(id)));

    return res.status(200).json({
      success: true,
      message: 'Bulk retry completed',
      results: {
        total: ledgerIds.length,
        successful: results.success,
        processing: results.processing,
        failed: results.failed,
        errors: results.errors
      }
    });
  } catch (error) {
    logger.error('Error in bulkRetryPayments', {
      error: error.message,
      stack: error.stack
    });
    return next(error);
  }
};
