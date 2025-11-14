/**
 * ENHANCED ADMIN DASHBOARD CONTROLLER
 *
 * Features:
 * - Real-time statistics
 * - User management
 * - Payment oversight
 * - System health monitoring
 * - Analytics & reports
 * - Role-based data access
 */

import { prisma } from '@shared/config/database.js';
import { format, subDays, startOfDay, endOfDay } from 'date-fns';
import logger from '@shared/utilities/logger.js';
import dotenv from 'dotenv';

dotenv.config();

/**
 * DASHBOARD OVERVIEW - Main Stats
 * Returns key metrics for admin dashboard homepage
 */
export const getDashboardOverview = async (req, res, next) => {
  try {
    const { id: userId, accessLevel } = req.user;

    // Get date ranges
    const today = new Date();
    const yesterday = subDays(today, 1);
    const last7Days = subDays(today, 7);
    const last30Days = subDays(today, 30);

    // Run all queries in parallel for performance
    const [
      // User counts
      totalUsers,
      activeUsersToday,
      newUsersLast7Days,
      usersByType,

      // Transaction stats
      totalTransactions,
      transactionsToday,
      totalPayouts,
      payoutsToday,
      failedPayments,

      // Coupon stats
      totalCoupons,
      scannedCoupons,
      couponsScannedToday,

      // Earnings
      totalEarnings,
      earningsToday,
      earningsLast30Days,

      // Stock movements
      stockMovements,

      // Recent activity
      recentTransactions,
      recentUsers
    ] = await Promise.all([
      // Users
      prisma.influencerCustomer.count({ where: { del: 0 } }),
      prisma.influencerCustomer.count({
        where: {
          del: 0,
          latestLogin: { gte: startOfDay(today) }
        }
      }),
      prisma.influencerCustomer.count({
        where: {
          del: 0,
          dateCreated: { gte: last7Days }
        }
      }),
      prisma.influencerCustomer.groupBy({
        by: ['type', 'influencerType'],
        where: { del: 0 },
        _count: { id: true }
      }),

      // Transactions
      prisma.influencerLedger.count(),
      prisma.influencerLedger.count({
        where: {
          dateCreated: {
            gte: startOfDay(today),
            lte: endOfDay(today)
          }
        }
      }),
      prisma.influencerLedger.aggregate({
        _sum: { credit: true },
        where: { credit: { gt: 0 } }
      }),
      prisma.influencerLedger.aggregate({
        _sum: { credit: true },
        where: {
          credit: { gt: 0 },
          dateCreated: {
            gte: startOfDay(today),
            lte: endOfDay(today)
          }
        }
      }),
      prisma.influencerLedger.count({
        where: {
          payoutStatus: 'FAILED'
        }
      }),

      // Coupons
      prisma.offerCoupon.count(),
      prisma.offerCoupon.count({ where: { scannedFlag: 1 } }),
      // Count scanned today via influencer_ledger since offer_coupon doesn't track scan date
      prisma.influencerLedger.count({
        where: {
          couponCode: { not: null },
          dateCreated: {
            gte: startOfDay(today),
            lte: endOfDay(today)
          }
        }
      }),

      // Earnings
      prisma.influencerCustomer.aggregate({
        _sum: { totalEarnings: true }
      }),
      prisma.influencerLedger.aggregate({
        _sum: { credit: true },
        where: {
          dateCreated: {
            gte: startOfDay(today),
            lte: endOfDay(today)
          }
        }
      }),
      prisma.influencerLedger.aggregate({
        _sum: { credit: true },
        where: {
          dateCreated: { gte: last30Days }
        }
      }),

      // Stock
      prisma.influencerCustomer.aggregate({
        _sum: {
          totalStockIn: true,
          totalStockOut: true,
          totalScan: true
        }
      }),

      // Recent data
      prisma.influencerLedger.findMany({
        take: 10,
        orderBy: { dateCreated: 'desc' },
        select: {
          id: true,
          trans_id: true,
          influencerName: true,
          influencer_mobile: true,
          credit: true,
          payoutStatus: true,
          dateCreated: true,
          couponCode: true
        }
      }),
      prisma.influencerCustomer.findMany({
        take: 10,
        where: { del: 0 },
        orderBy: { dateCreated: 'desc' },
        select: {
          id: true,
          name: true,
          mobileNo: true,
          influencerType: true,
          status: true,
          dateCreated: true,
          totalEarnings: true
        }
      })
    ]);

    // Calculate growth percentages (compare with yesterday for quick view)
    // This is simplified - in production you'd want to compare with last week/month

    const response = {
      success: true,
      data: {
        summary: {
          users: {
            total: totalUsers,
            activeToday: activeUsersToday,
            newLast7Days: newUsersLast7Days,
            byType: usersByType.reduce((acc, item) => {
              acc[item.influencerType || `Type_${item.type}`] = item._count.id;
              return acc;
            }, {})
          },
          transactions: {
            total: totalTransactions,
            today: transactionsToday,
            failed: failedPayments
          },
          payouts: {
            totalAmount: totalPayouts._sum.credit || 0,
            todayAmount: payoutsToday._sum.credit || 0,
            currency: 'INR'
          },
          coupons: {
            total: totalCoupons,
            scanned: scannedCoupons,
            scannedToday: couponsScannedToday,
            remaining: totalCoupons - scannedCoupons,
            scanRate: totalCoupons > 0 ? ((scannedCoupons / totalCoupons) * 100).toFixed(2) : 0
          },
          earnings: {
            total: totalEarnings._sum.totalEarnings || 0,
            today: earningsToday._sum.credit || 0,
            last30Days: earningsLast30Days._sum.credit || 0
          },
          stock: {
            totalIn: stockMovements._sum.totalStockIn || 0,
            totalOut: stockMovements._sum.totalStockOut || 0,
            totalScans: stockMovements._sum.totalScan || 0
          }
        },
        recentActivity: {
          transactions: recentTransactions.map(t => ({
            ...t,
            dateCreated: format(new Date(t.dateCreated), 'yyyy-MM-dd HH:mm:ss')
          })),
          users: recentUsers.map(u => ({
            ...u,
            dateCreated: format(new Date(u.dateCreated), 'yyyy-MM-dd HH:mm:ss')
          }))
        },
        timestamp: new Date().toISOString()
      }
    };

    return res.status(200).json(response);

  } catch (error) {
    logger.error('Error in getDashboardOverview:', error);
    return next(error);
  }
};

/**
 * USER MANAGEMENT - List with pagination and filters
 */
export const getUserManagement = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 20,
      type,
      status,
      search,
      dateFrom,
      dateTo
    } = req.query;

    const skip = (page - 1) * limit;
    const take = parseInt(limit);
    const pageNum = parseInt(page);

    let where = { del: 0 };
    if (type) where.type = parseInt(type);
    if (status) where.status = status;
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { companyName: { contains: search } },
        { mobileNo: { contains: search } },
        { upiId: { contains: search } },
      ];
    }
    if (dateFrom && dateTo) {
      where.dateCreated = {
        gte: new Date(dateFrom),
        lte: new Date(dateTo),
      };
    }

    const [users, total] = await Promise.all([
      prisma.influencerCustomer.findMany({
        where,
        skip,
        take,
        orderBy: { dateCreated: 'desc' },
        select: {
          id: true,
          name: true,
          companyName: true,
          mobileNo: true,
          supportContactNo: true,
          influencerType: true,
          type: true,
          status: true,
          totalEarnings: true,
          totalScan: true,
          totalStockIn: true,
          totalStockOut: true,
          upiId: true,
          state: true,
          city: true,
          dateCreated: true,
          latestLogin: true,
          loginStatus: true,
          uniqueId: true
        }
      }),
      prisma.influencerCustomer.count({ where })
    ]);

    const ssIds = users.map(u => u.id);

    const assignRows = await prisma.infToInfAssign.findMany({
      where: { infId: { in: ssIds }, del: 0 },
      select: { infId: true, assignedInfId: true }
    });

    const ssToAssignedIdsMap = {};
    for (const row of assignRows) {
      if (!ssToAssignedIdsMap[row.infId]) ssToAssignedIdsMap[row.infId] = [];
      ssToAssignedIdsMap[row.infId].push(row.assignedInfId);
    }

    const allAssignedIds = Array.from(
      new Set(assignRows.map(r => r.assignedInfId))
    );

    const assignedInfos = await prisma.influencerCustomer.findMany({
      where: { id: { in: allAssignedIds } },
      select: { id: true, name: true, mobileNo: true }
    });

    const distInfoById = assignedInfos.reduce((acc, cur) => {
      acc[cur.id] = cur;
      return acc;
    }, {});

    const formattedUsers = users.map(u => {
      const assignedIds = ssToAssignedIdsMap[u.id] || [];
      const assignedInfo = assignedIds
        .map(id => distInfoById[id])
        .filter(Boolean);

      return {
        ...u,
        ssAssignedDistIds: assignedIds, 
        ssAssignedDistInfo: assignedInfo, 
      };
    });

    return res.status(200).json({
      success: true,
      data: formattedUsers,
      pagination: {
        page: pageNum,
        limit: take,
        total: Number(total),
        pages: Math.ceil(Number(total) / take),
      }
    });
  } catch (error) {
    logger.error('Error in getUserManagement:', error);
    return next(error);
  }
};

/**
 * PAYMENT MONITORING - Track all payments
 */
export const getPaymentMonitoring = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 20,
      status,
      dateFrom,
      dateTo
    } = req.query;

    const skip = (page - 1) * limit;
    let where = {};

    if (status) where.payoutStatus = status;
    if (dateFrom && dateTo) {
      where.dateCreated = {
        gte: new Date(dateFrom),
        lte: new Date(dateTo)
      };
    }

    const [payments, total, stats] = await Promise.all([
      prisma.influencerLedger.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: { dateCreated: 'desc' },
        select: {
          id: true,
          trans_id: true,
          influencerId: true,
          influencerName: true,
          influencer_mobile: true,
          influencerType: true,
          credit: true,
          debit: true,
          balance: true,
          payoutStatus: true,
          payoutTransactionId: true,
          payoutMethod: true,
          upiId: true,
          couponCode: true,
          dateCreated: true,
          payoutError: true
        }
      }),
      prisma.influencerLedger.count({ where }),
      prisma.influencerLedger.groupBy({
        by: ['payoutStatus'],
        _count: { id: true },
        _sum: { credit: true }
      })
    ]);

    const codes = Array.from(
      new Set(
        payments
          .map(p => p.couponCode)
          .filter(c => !!c && String(c).trim() !== "")
      )
    );

    const coupons = codes.length
      ? await prisma.offerCoupon.findMany({
          where: { couponCode: { in: codes } },
          select: { couponCode: true, serial_no: true }
        })
      : [];

    const codeToSerial = new Map(
      coupons.map(c => [String(c.couponCode), c.serial_no ?? ""])
    );

    const transformedPayments = payments.map(p => ({
      id: p.id,
      txnid: p.trans_id || `#TXN-${p.id}`,
      customerName: p.influencerName || 'N/A',
      customerCode: p.influencer_mobile || 'N/A',
      amount: p.credit || 0,
      couponCode: p.couponCode,
      serial_no: p.couponCode ? (codeToSerial.get(String(p.couponCode)) ?? "") : "",
      infId: p.influencerId,
      upiId: p.upiId || 'N/A',
      status: (p.payoutStatus || 'PENDING').toLowerCase(),
      method: p.payoutMethod || 'UPI',
      transactionId: p.payoutTransactionId,
      dateCreated: p.dateCreated,
      error: p.payoutError
    }));

    const summary = stats.reduce((acc, item) => {
      const status = item.payoutStatus || 'UNKNOWN';
      if (status === 'SUCCESS') {
        acc.completedAmount = (item._sum.credit || 0);
      } else if (status === 'PENDING') {
        acc.pendingAmount = (item._sum.credit || 0);
      } else if (status === 'FAILED') {
        acc.failedAmount = (item._sum.credit || 0);
      }
      acc.totalAmount += (item._sum.credit || 0);
      return acc;
    }, { totalAmount: 0, completedAmount: 0, pendingAmount: 0, failedAmount: 0 });

    return res.status(200).json({
      success: true,
      payments: transformedPayments,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: Number(total),
        pages: Math.ceil(Number(total) / parseInt(limit))
      },
      summary
    });

  } catch (error) {
    logger.error('Error in getPaymentMonitoring:', error);
    return next(error);
  }
};

/**
 * ANALYTICS - Comprehensive analytics data with summary and time series
 */
export const getAnalytics = async (req, res, next) => {
  try {
    const { startDate, endDate, groupBy = 'day' } = req.query;

    const dateFrom = startDate ? new Date(startDate) : subDays(new Date(), 30);
    const dateTo = endDate ? endOfDay(new Date(endDate)) : endOfDay(new Date());

    // Fetch all data in parallel
    const [earningsData, scansData, usersData] = await Promise.all([
      // Earnings
      prisma.influencerLedger.findMany({
        where: {
          dateCreated: { gte: dateFrom, lte: dateTo },
          influencer_type_id: 3 // Retailers
        },
        select: {
          credit: true,
          dateCreated: true
        }
      }),
      // Scans - Get from influencer_ledger (when scans actually happened)
      prisma.influencerLedger.findMany({
        where: {
          dateCreated: { gte: dateFrom, lte: dateTo },
          couponCode: { not: null } // Only scan transactions (have coupon codes)
        },
        select: {
          dateCreated: true
        }
      }),
      // New users
      prisma.influencerCustomer.findMany({
        where: {
          del: 0,
          dateCreated: { gte: dateFrom, lte: dateTo }
        },
        select: {
          dateCreated: true,
          type: true,
          influencerType: true
        }
      })
    ]);

    // Group data by date
    const earningsByDate = earningsData.reduce((acc, item) => {
      const date = format(new Date(item.dateCreated), 'yyyy-MM-dd');
      acc[date] = (acc[date] || 0) + Number(item.credit || 0);
      return acc;
    }, {});

    const scansByDate = scansData.reduce((acc, item) => {
      const date = format(new Date(item.dateCreated), 'yyyy-MM-dd');
      acc[date] = (acc[date] || 0) + 1;
      return acc;
    }, {});

    const usersByDate = usersData.reduce((acc, item) => {
      const date = format(new Date(item.dateCreated), 'yyyy-MM-dd');
      acc[date] = (acc[date] || 0) + 1;
      return acc;
    }, {});

    // Group users by date and type
    const usersByDateAndType = usersData.reduce((acc, item) => {
      const date = format(new Date(item.dateCreated), 'yyyy-MM-dd');
      if (!acc[date]) acc[date] = {};
      const typeName = item.influencerType || 'Unknown';
      acc[date][typeName] = (acc[date][typeName] || 0) + 1;
      return acc;
    }, {});

    // Get all unique dates and sort them
    const allDates = new Set([
      ...Object.keys(earningsByDate),
      ...Object.keys(scansByDate),
      ...Object.keys(usersByDate)
    ]);

    // Create time series data
    const timeSeries = Array.from(allDates)
      .sort((a, b) => new Date(a) - new Date(b))
      .map(date => ({
        date,
        earnings: earningsByDate[date] || 0,
        scans: scansByDate[date] || 0,
        newUsers: usersByDate[date] || 0,
        newUsersDistributor: usersByDateAndType[date]?.['Distributor'] || 0,
        newUsersRetailer: usersByDateAndType[date]?.['Retailer'] || 0,
        newUsersSuperStockist: usersByDateAndType[date]?.['Super Stockist'] || 0,
        newUsersFactory: usersByDateAndType[date]?.['Factory'] || 0
      }));

    // Calculate summary
    const totalEarnings = Object.values(earningsByDate).reduce((sum, val) => sum + val, 0);
    const totalScans = Object.values(scansByDate).reduce((sum, val) => sum + val, 0);
    const newUsers = Object.values(usersByDate).reduce((sum, val) => sum + val, 0);

    const daysDiff = Math.max(1, Math.ceil((dateTo - dateFrom) / (1000 * 60 * 60 * 24)));
    const avgDailyGrowth = newUsers > 0 ? ((newUsers / daysDiff) * 100).toFixed(2) : 0;

    return res.status(200).json({
      success: true,
      data: {
        summary: {
          totalEarnings,
          totalScans,
          newUsers,
          avgDailyGrowth
        },
        timeSeries
      }
    });

  } catch (error) {
    logger.error('Error in getAnalytics:', error);
    return next(error);
  }
};

/**
 * SYSTEM HEALTH - Monitor system status
 */
export const getSystemHealth = async (req, res, next) => {
  try {
    const startTime = Date.now();

    const [
      dbStatus,
      tableCount,
      activeSessions,
      totalTransactions
    ] = await Promise.all([
      // Test database connection
      prisma.$queryRaw`SELECT 1 as connected`
        .then(() => 'healthy')
        .catch(() => 'error'),

      // Count total tables
      prisma.$queryRaw`
        SELECT COUNT(*) as count
        FROM information_schema.TABLES
        WHERE table_schema = DATABASE()
      `.then(result => Number(result[0]?.count) || 0).catch(() => 0),

      // Count active sessions (from Redis or estimate from recent logins)
      prisma.influencerCustomer.count({
        where: {
          del: 0,
          status: 'Approved',
          dateCreated: { gte: subDays(new Date(), 30) } // Active in last 30 days
        }
      }).catch(() => 0),

      // Total transactions in last 24h
      prisma.influencerLedger.count({
        where: {
          dateCreated: { gte: subDays(new Date(), 1) }
        }
      }).catch(() => 0)
    ]);

    const dbResponseTime = Date.now() - startTime;

    // Convert all BigInt values to Number for JSON serialization
    const totalCount = Number(totalTransactions);
    const sessionsCount = Number(activeSessions);
    const tablesCount = Number(tableCount);

    // Redis status (simplified - assuming healthy if we got this far)
    const redisStatus = 'healthy';

    const overallStatus = dbStatus === 'healthy' ? 'healthy' : 'error';

    // Convert the entire response to JSON manually to handle BigInts
    const response = {
      success: true,
      health: {
        overallStatus,
        database: {
          status: dbStatus,
          connections: 1,
          responseTime: dbResponseTime,
          tables: tablesCount
        },
        redis: {
          status: redisStatus,
          clients: 0,
          memoryUsage: 0,
          keys: 0
        },
        metrics: {
          apiResponseTime: dbResponseTime,
          activeSessions: sessionsCount,
          totalTransactions24h: totalCount
        },
        timestamp: new Date().toISOString()
      }
    };

    // Use JSON.stringify with BigInt replacer to catch any remaining BigInts
    return res.status(200)
      .setHeader('Content-Type', 'application/json')
      .send(JSON.stringify(response, (key, value) =>
        typeof value === 'bigint' ? Number(value) : value
      ));

  } catch (error) {
    logger.error('Error in getSystemHealth:', error);
    console.error('Full error details:', error);
    return res.status(500).json({
      success: false,
      health: {
        overallStatus: 'error',
        error: error.message || 'Failed to retrieve system health',
        database: { status: 'error', connections: 0, responseTime: 0, tables: 0 },
        redis: { status: 'error', clients: 0, memoryUsage: 0, keys: 0 },
        metrics: { apiResponseTime: 0, activeSessions: 0, totalTransactions24h: 0 }
      }
    });
  }
};

/**
 * UPDATE USER STATUS - Approve/Reject/Suspend users
 */
export const updateUserStatus = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { status, reason } = req.body;
    const { id: adminId, name: adminName } = req.user;

    if (!['Approved', 'Rejected', 'Suspended', 'Pending'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status value'
      });
    }

    const user = await prisma.influencerCustomer.update({
      where: { id: parseInt(userId) },
      data: {
        status,
        rejectReason: reason || null,
        statusChangeDate: new Date(),
        statusChangeBy: adminId,
        lastUpdatedBy: `${adminId}`,
        lastUpdatedOn: new Date()
      }
    });

    logger.info(`User ${userId} status changed to ${status} by admin ${adminName}`);

    return res.status(200).json({
      success: true,
      message: `User status updated to ${status}`,
      data: user
    });

  } catch (error) {
    logger.error('Error in updateUserStatus:', error);
    return next(error);
  }
};

/**
 * QR CODE MANAGEMENT - List with pagination and filters
 */
export const getQRCodeManagement = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 20,
      search,
      status,
      dateFrom,
      dateTo
    } = req.query;

    const validPage = Math.max(1, parseInt(page) || 1);
    const validLimit = Math.max(1, Math.min(100, parseInt(limit) || 20));
    const skip = (validPage - 1) * validLimit;

    // Build where clause
    const where = {};

    if (search) {
      where.OR = [
        { couponCode: { contains: search } },
        { serial_no: { contains: search } }
      ];
    }

    if (status === 'scanned') {
      where.scannedFlag = 1;
    } else if (status === 'factoryScan') {
      where.factoryStockOutFlag = 1;
    } else if (status === 'ssScan') {
      where.ssStockOutFlag = 1;
    }

    if (dateFrom || dateTo) {
      where.dateCreated = {};
      if (dateFrom) where.dateCreated.gte = new Date(dateFrom);
      if (dateTo) where.dateCreated.lte = endOfDay(new Date(dateTo));
    }

    // Get QR codes with pagination
    const [qrCodes, total, totalAll, scannedCount, unscannedCount] = await Promise.all([
      prisma.offerCoupon.findMany({
        where,
        skip,
        take: validLimit,
        orderBy: { dateCreated: 'desc' },
        select: {
          id: true,
          couponCode: true,
          serial_no: true,
          scannedFlag: true,
          dateCreated: true,
          factoryStockOutFlag: true,
          ssStockOutFlag: true,
          link_coupon_code: true
        }
      }),
      prisma.offerCoupon.count({ where }), // Filtered count for pagination
      prisma.offerCoupon.count(), // Total count for summary
      prisma.offerCoupon.count({ where: { scannedFlag: 1 } }),
      prisma.offerCoupon.count({ where: { scannedFlag: 0 } })
    ]);

    // Get scan information from influencer_ledger for scanned QR codes
    const scannedQRCodes = qrCodes.filter(qr => qr.scannedFlag === 1).map(qr => qr.couponCode);
    const scanInfo = scannedQRCodes.length > 0 ? await prisma.influencerLedger.findMany({
      where: {
        couponCode: { in: scannedQRCodes }
      },
      select: {
        couponCode: true,
        influencerName: true,
        influencer_mobile: true,
        dateCreated: true
      },
      orderBy: { dateCreated: 'desc' },
      distinct: ['couponCode']
    }) : [];

    const scanInfoMap = scanInfo.reduce((acc, info) => {
      acc[info.couponCode] = info;
      return acc;
    }, {});

    // Format data
    const formattedQRCodes = qrCodes.map(qr => {
      const scanData = scanInfoMap[qr.couponCode];
      return {
        id: qr.id,
        couponCode: qr.couponCode,
        url: qr.link_coupon_code,
        batchNumber: qr.serial_no,
        scannedFlag: qr.scannedFlag,
        factoryStockOutFlag: qr.factoryStockOutFlag,
        ssStockOutFlag: qr.ssStockOutFlag,
        scannedBy: scanData ? true : false,
        scannedByName: scanData?.influencerName || null,
        scannedByPhone: scanData?.influencer_mobile || null,
        scannedDate: scanData?.dateCreated ? format(new Date(scanData.dateCreated), 'yyyy-MM-dd HH:mm:ss') : null,
        dateCreated: qr.dateCreated ? format(new Date(qr.dateCreated), 'yyyy-MM-dd HH:mm:ss') : null
      };
    });

    const scanRate = totalAll > 0 ? ((scannedCount / totalAll) * 100).toFixed(2) : 0;

    return res.status(200).json({
      success: true,
      data: {
        data: formattedQRCodes,
        pagination: {
          page: validPage,
          limit: validLimit,
          total,
          pages: Math.ceil(total / validLimit)
        },
        summary: {
          total: totalAll,
          scanned: scannedCount,
          unscanned: unscannedCount,
          scanRate
        }
      }
    });

  } catch (error) {
    logger.error('Error in getQRCodeManagement:', error);
    return next(error);
  }
};
