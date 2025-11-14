import { prisma } from '@shared/config/database.js';
import { initiateEasebuzzTransfer } from './easebuzzService.js';
import logger from '@shared/utilities/logger.js';

/**
 * Retry failed payment for a specific ledger entry
 * This allows compensation for legitimate payment failures without allowing QR code reuse
 */
export async function retryFailedPayment(ledgerId) {
  try {
    // Fetch the failed ledger entry
    const ledgerEntry = await prisma.influencerLedger.findFirst({
      where: {
        id: ledgerId,
        payoutStatus: 'FAILED'
      }
    });

    if (!ledgerEntry) {
      return {
        success: false,
        message: 'Ledger entry not found or payment already processed'
      };
    }

    logger.info(`Retrying failed payment`, {
      ledgerId,
      couponCode: ledgerEntry.couponCode,
      amount: ledgerEntry.credit,
      originalTxnId: ledgerEntry.trans_id
    });

    // Attempt payment again
    const payoutResponse = await initiateEasebuzzTransfer({
      amount: ledgerEntry.credit,
      upiId: ledgerEntry.upiId,
      name: ledgerEntry.influencerName
    });

    // Update ledger based on retry result
    if (payoutResponse.status === "SUCCESS") {
      await prisma.influencerLedger.update({
        where: { id: ledgerId },
        data: {
          payoutStatus: 'SUCCESS',
          payoutTransactionId: payoutResponse.transactionId,
          payoutUniqueRequestNumber: payoutResponse.uniqueRequestNumber,
          payoutMethod: 'UPI',
          payoutBeneficiaryCode: payoutResponse.beneficiaryCode,
          transactionRemark: ledgerEntry.transactionRemark.replace('FAILED: ', 'RETRY SUCCESS: ')
        }
      });

      logger.info(`Payment retry successful`, {
        ledgerId,
        couponCode: ledgerEntry.couponCode,
        payoutTxnId: payoutResponse.transactionId
      });

      return {
        success: true,
        message: 'Payment retry successful',
        transactionId: payoutResponse.transactionId
      };
    } else if (payoutResponse.status === "INPROCESS") {
      await prisma.influencerLedger.update({
        where: { id: ledgerId },
        data: {
          payoutStatus: 'PROCESSING',
          payoutTransactionId: payoutResponse.transactionId,
          transactionRemark: ledgerEntry.transactionRemark.replace('FAILED: ', 'RETRY PROCESSING: ')
        }
      });

      logger.info(`Payment retry in process`, {
        ledgerId,
        couponCode: ledgerEntry.couponCode,
        payoutTxnId: payoutResponse.transactionId
      });

      return {
        success: true,
        message: 'Payment retry in process',
        transactionId: payoutResponse.transactionId
      };
    } else {
      // Still failed - update error message
      await prisma.influencerLedger.update({
        where: { id: ledgerId },
        data: {
          transactionRemark: `${ledgerEntry.transactionRemark} | RETRY FAILED: ${payoutResponse.message}`
        }
      });

      logger.error(`Payment retry failed`, {
        ledgerId,
        couponCode: ledgerEntry.couponCode,
        error: payoutResponse.message
      });

      return {
        success: false,
        message: 'Payment retry failed: ' + payoutResponse.message
      };
    }
  } catch (error) {
    logger.error(`Error retrying payment`, {
      ledgerId,
      error: error.message,
      stack: error.stack
    });

    return {
      success: false,
      message: 'Error retrying payment: ' + error.message
    };
  }
}

/**
 * Get all failed payments that need manual review
 */
export async function getFailedPayments({ limit = 50, offset = 0, userId = null }) {
  try {
    const where = {
      payoutStatus: 'FAILED'
    };

    if (userId) {
      where.influencerId = userId;
    }

    const [failedPayments, total] = await Promise.all([
      prisma.influencerLedger.findMany({
        where,
        orderBy: { dateCreated: 'desc' },
        take: limit,
        skip: offset,
        select: {
          id: true,
          trans_id: true,
          couponCode: true,
          influencerId: true,
          influencerName: true,
          credit: true,
          upiId: true,
          payoutStatus: true,
          payoutTransactionId: true,
          transactionRemark: true,
          dateCreated: true
        }
      }),
      prisma.influencerLedger.count({ where })
    ]);

    return {
      success: true,
      data: failedPayments,
      total,
      limit,
      offset
    };
  } catch (error) {
    logger.error(`Error fetching failed payments`, {
      error: error.message
    });

    return {
      success: false,
      message: 'Error fetching failed payments: ' + error.message
    };
  }
}

/**
 * Bulk retry failed payments
 */
export async function bulkRetryFailedPayments(ledgerIds) {
  const results = {
    success: 0,
    failed: 0,
    processing: 0,
    errors: []
  };

  for (const ledgerId of ledgerIds) {
    const result = await retryFailedPayment(ledgerId);

    if (result.success) {
      if (result.message.includes('process')) {
        results.processing++;
      } else {
        results.success++;
      }
    } else {
      results.failed++;
      results.errors.push({
        ledgerId,
        error: result.message
      });
    }

    // Small delay to avoid rate limiting
    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  logger.info(`Bulk retry completed`, {
    total: ledgerIds.length,
    ...results
  });

  return results;
}
