import { prisma } from '@shared/config/database.js';
import { downloadInfluencerLedgerCSV } from "../reports/index.js";
import path from "path";
import dotenv from 'dotenv';
dotenv.config();

export const qrCodeData = async (req, res, next) => {
  try {
    const { search, limit, start, status, tab } = req.query;

    if (!tab || (tab !== 'Box' && tab !== 'Child')) {
      return res.status(200).json({ success: false, message: 'Tab is required or invalid' });
    }

    const where = {
      couponTypeId: tab === 'Box' ? 1 : 2,
      del: false,
      ...(search && search.trim().length > 0 && {
        OR: [
          { couponCode: { contains: search.trim() } },
          { serial_no: { contains: search.trim() } },
          { productDetail: { contains: search.trim() } }
        ]
      })
    };

    if (status === 'scanned') {
      where.scannedFlag = 1;
    } else if (status === 'factoryScan') {
      where.factoryStockOutFlag = 1;
    } else if (status === 'ssScan') {
      where.ssStockOutFlag = 1;
    }

    const [result, count, allCount, totalAll, scannedCount, unscannedCount] = await Promise.all([
      prisma.offerCoupon.findMany({
        where,
        skip: start ? Number(start) : 0,
        take: limit ? Number(limit) : undefined,
        orderBy: { id: 'desc' },
      }),
      prisma.offerCoupon.count({ where }),
      prisma.offerCoupon.count({
        where: { del: false, couponTypeId: tab === 'Box' ? 1 : 2 },
      }),
      prisma.offerCoupon.count(),
      prisma.offerCoupon.count({ where: { scannedFlag: 1 } }),
      prisma.offerCoupon.count({ where: { scannedFlag: 0 } })
    ]);

    const scanRate = totalAll > 0 ? ((scannedCount / totalAll) * 100).toFixed(2) : 0;

    return res.status(200).json({
      success: true,
      result,
      count,
      tab_count: { all_count: allCount },
      summary: { total: totalAll, scanned: scannedCount, unscanned: unscannedCount, scanRate}
    });
  } catch (error) {
    console.error('Error in qrCodeData:', error);
    return next(error);
  }
};

export const qrStatusChange = async (req, res, next) => {
  try {
    const { id, status } = req.body;

    if (!id || id <= 0) {
      return res.status(200).json({
        success: false,
        message: "Id is Required",
      });
    }

    const updated = await prisma.offerCoupon.updateMany({
      where: { id: Number(id) },
      data: { status: Number(status) },
    });

    if (updated.count > 0) {
      return res.status(200).json({
        success: true,
        message: "Updated Successfully",
      });
    } else {
      return res.status(200).json({
        success: false,
        message: "Failed to Update",
      });
    }
  } catch (error) {
    console.error("qrStatusChange error:", error);
    return next(error);
  }
};

export const resetFailedPayments = async (req, res, next) => {
  try {
    const { couponCode, amount, infId } = req.body;

    if (!couponCode || !amount || !infId) {
      return res.status(200).json({ 
        success: false, 
        message: 'Coupon Code, Credit and Influencer Id are required' 
      });
    }

    const creditNum = parseFloat(amount);
    if (isNaN(creditNum) || creditNum <= 0) {
      return res.status(200).json({ 
        success: false, 
        message: 'Invalid credit value' 
      });
    }

    const result = await prisma.$transaction(async (tx) => {
      const existingCoupon = await tx.offerCoupon.findFirst({
        where: { couponCode: couponCode }
      });

      if (!existingCoupon) {
        throw new Error('Coupon not found');
      }

      if (existingCoupon.scannedFlag === 0) {
        throw new Error('Coupon is already reset');
      }

      const couponId = await tx.offerCoupon.findFirst({
        where: { couponCode: couponCode },
        select: { id: true }
      });

      const updateScanFlag = await tx.offerCoupon.update({
        where: { id: couponId.id },
        data: { scannedFlag: 0 }
      });

      const updateInfPoint = await tx.influencerCustomer.update({
        where: { id: infId },
        data: { 
          totalScan: { decrement: 1 }, 
          totalEarnings: { decrement: creditNum } 
        }
      });

      const deleteIdempotency = await tx.payoutIdempotency.deleteMany({
        where: { couponCode: couponCode }
      });

      const deleteInfLedger = await tx.influencerLedger.deleteMany({
        where: { couponCode: couponCode }
      });

      return { 
        updateScanFlag, 
        updateInfPoint, 
        deleteIdempotency: deleteIdempotency.count, 
        deleteInfLedger: deleteInfLedger.count 
      };
    });

    return res.status(200).json({
      success: true,
      message: 'Payment reset successfully',
      data: result
    });

  } catch (error) {
    console.error("resetFailedPayment error:", error);
    
    if (error.message === 'Coupon not found' || error.message === 'Coupon is already reset') {
      return res.status(200).json({ 
        success: false, 
        message: error.message 
      });
    }
    return next(error);
  }
};

export const resetAllFailedPayments = async (req, res, next) => {
  try {
    const failedRows = await prisma.influencerLedger.findMany({
      where: { payoutStatus: "FAILED" },
      take: 50,
      select: { couponCode: true, credit: true, influencerId: true }
    });

    if (!failedRows.length) {
      return res.status(200).json({
        success: false,
        message: "No failed payments found."
      });
    }

    const csvPath = await downloadInfluencerLedgerCSV({ payoutStatus: "FAILED" });
    if (!csvPath) {
      return res.status(200).json({
        success: false,
        message: "Failed to generate CSV backup"
      });
    }

    const summary = [];
    const resetCoupons = [];
    const skippedCoupons = [];
    const notFoundCoupons = [];

    await prisma.$transaction(async (tx) => {
      for (const row of failedRows) {
        const { couponCode, credit, influencerId } = row;
        const creditNum = parseFloat(credit || 0);

        const coupon = await tx.offerCoupon.findFirst({
          where: { couponCode },
          select: { id: true, scannedFlag: true }
        });

        if (!coupon) {
          summary.push({ couponCode, error: "Coupon not found" });
          notFoundCoupons.push(couponCode);
          continue;
        }

        if (coupon.scannedFlag === 0) {
          summary.push({ couponCode, error: "Already reset" });
          skippedCoupons.push(couponCode);
          continue;
        }

        await tx.offerCoupon.update({
          where: { id: coupon.id },
          data: { scannedFlag: 0 }
        });

        await tx.influencerCustomer.update({
          where: { id: influencerId },
          data: {
            totalScan: { decrement: 1 },
            totalEarnings: { decrement: creditNum }
          }
        });

        await tx.payoutIdempotency.deleteMany({ where: { couponCode } });
        await tx.influencerLedger.deleteMany({ where: { couponCode } });

        summary.push({ couponCode, status: "reset" });
        resetCoupons.push(couponCode);
      }
    },{ timeout: 30000 });

    return res.status(200).json({
      success: true,
      message: "Failed payment(s) reset successfully.",
      csvPath,
      fileUrl: `/uploads/Download_excel/${path.basename(csvPath)}`,
      totalProcessed: failedRows.length,

      resetCoupons,
      skippedCoupons,
      notFoundCoupons,
      summary
    });

  } catch (error) {
    console.error("resetAllFailedPayments error:", error);
    return next(error);
  }
};

export const ssStockOutManual = async (req, res, next) => {
  const { couponCodes, ssId, distId } = req.body;

  const codes = Array.isArray(couponCodes) ? couponCodes : (typeof couponCodes === 'string' && couponCodes.trim() ? [couponCodes.trim()] : []);

  if (!codes.length) {
    return res.status(400).json({ success: false, message: 'couponCodes (string or string[]) is required' });
  }
  if (!ssId) return res.status(400).json({ success: false, message: 'Super Stockist ssId is required' });
  if (!distId) return res.status(400).json({ success: false, message: 'Distributor distId is required' });

  const uniqueCodes = [...new Set(codes)];

  try {
    const result = await prisma.$transaction(async (trans) => {
      const [superStockist, distributor] = await Promise.all([
        trans.influencerCustomer.findFirst({
          where: { id: ssId, status: 'Approved', type: 5 },
          select: { id: true, name: true, mobileNo: true, type: true, totalStockIn: true, totalStockOut: true },
        }),
        trans.influencerCustomer.findFirst({
          where: { id: distId, status: 'Approved', type: 1 },
          select: { id: true, name: true, mobileNo: true, type: true, totalStockIn: true },
        }),
      ]);

      if (!superStockist) throw new Error('Super Stockist not found or not approved');
      if (!distributor) throw new Error('Distributor not found or not approved');
      if (superStockist.type === 3) throw new Error('You are not allowed to scan (Box Coupon)');

      const coupons = await trans.offerCoupon.findMany({
        where: { couponCode: { in: uniqueCodes }, del: false },
        select: { id: true, couponCode: true, couponType: true, productDetail: true, productId: true, serial_no: true, ssStockOutFlag: true, factoryStockOutFlag: true, stockInFlag: true },
      });

      if (coupons.length === 0) throw new Error('No valid master coupons found for provided couponCodes');

      const wrongType = [];
      const alreadySSOut = [];
      const toProcess = [];

      for (const c of coupons) {
        if (c.couponType !== 'Master Box') {
          wrongType.push(c.couponCode);
          continue;
        }
        if (c.ssStockOutFlag === 1) {
          alreadySSOut.push(c.couponCode);
          continue;
        }
        toProcess.push(c);
      }

      if (wrongType.length) {
        throw new Error(`Invalid QR (Only Master Box coupons): ${wrongType.join(', ')}`);
      }
      if (!toProcess.length) {
        throw new Error(`Already Scanned (Stock Out Already Done) for: ${alreadySSOut.join(', ')}`);
      }

      const productIds = [...new Set(toProcess.map(c => c.productId).filter(Boolean))];
      const productMap = new Map(
        (productIds.length
          ? await trans.masterProduct.findMany({
              where: { id: { in: productIds }, del: false },
              select: { id: true, productName: true },
            })
          : []
        ).map(p => [p.id, p])
      );

      const now = new Date();
      const ledgerBatch = [];
      const updatesOffer = [];
      let totalNewSSStockInFromFactory = 0;
      let totalChildrenToDistributor = 0;

      const parseProdNameFromDetail = (detail) => {
        if (!detail || typeof detail !== 'string') return 'Unknown Product';
        return detail.replace(/#PROD-\d+/g, '').trim() || 'Unknown Product';
      };

      for (const master of toProcess) {
        if (master.factoryStockOutFlag === 0) {
          const factory = await trans.influencerCustomer.findFirst({
            where: { type: 7, status: 'Approved' },
            select: { id: true, name: true, mobileNo: true },
          });
          if (!factory) throw new Error('Factory data not found');

          const prodNameFromDetail = parseProdNameFromDetail(master.productDetail);

          ledgerBatch.push({
            date_created: now,
            influencer_id: factory.id,
            influencer_type: 7,
            influencer_name: factory.name,
            influencer_mobile: factory.mobileNo,
            transfer_to_id: superStockist.id,
            transfer_to_type: 5,
            transfer_to_name: superStockist.name || 'Super Stockist',
            transfer_to_mobile: superStockist.mobileNo,
            prod_name: prodNameFromDetail,
            stck_txn_rmrk: `Stock Out Master Box ${master.couponCode}`,
            coupon_code: master.couponCode,
            ledger_type: 'Stock Out',
          });

          ledgerBatch.push({
            date_created: now,
            influencer_id: superStockist.id,
            influencer_type: 5,
            influencer_name: superStockist.name || 'Super Stockist',
            influencer_mobile: superStockist.mobileNo,
            prod_name: prodNameFromDetail,
            stck_txn_rmrk: `Stock In Master Box ${master.couponCode}`,
            coupon_code: master.couponCode,
            ledger_type: 'Stock In',
          });

          updatesOffer.push({
            where: { id: master.id },
            data: { factoryStockOutFlag: 1, stockInFlag: 1 },
          });

          totalNewSSStockInFromFactory += 1;

          await Promise.all([
            trans.influencerCustomer.update({
              where: { id: superStockist.id },
              data: { totalStockIn: { increment: 1 } },
            }),
            trans.influencerCustomer.update({
              where: { id: factory.id },
              data: { totalStockOut: { increment: 1 } },
            }),
          ]);
        }

        const childCount = await trans.offerCoupon.count({
          where: { serial_no: { startsWith: master.serial_no + '-' }, del: false },
        });
        totalChildrenToDistributor += childCount;

        const prodName = productMap.get(master.productId)?.productName || 'Unknown Product';

        ledgerBatch.push({
          date_created: now,
          influencer_id: superStockist.id,
          influencer_type: 5,
          influencer_name: superStockist.name || 'Super Stockist',
          influencer_mobile: superStockist.mobileNo,
          transfer_to_id: distributor.id,
          transfer_to_type: 1,
          transfer_to_name: distributor.name,
          transfer_to_mobile: distributor.mobileNo,
          prod_name: prodName,
          stck_txn_rmrk: `Stock Out Master Box ${master.couponCode}`,
          coupon_code: master.couponCode,
          ledger_type: 'Stock Out',
        });

        ledgerBatch.push({
          date_created: now,
          influencer_id: distributor.id,
          influencer_type: 1,
          influencer_name: distributor.name,
          influencer_mobile: distributor.mobileNo,
          prod_name: prodName,
          stck_txn_rmrk: `Stock In Distributor (includes ${childCount} child coupons)`,
          coupon_code: master.couponCode,
          ledger_type: 'Stock In',
        });

        updatesOffer.push({
          where: { id: master.id },
          data: { ssStockOutFlag: 1 },
        });
      }

      if (ledgerBatch.length) {
        await trans.ssStockLedger.createMany({ data: ledgerBatch });
      }

      if (updatesOffer.length) {
        await Promise.all(updatesOffer.map(u => trans.offerCoupon.update(u)));
      }

      await Promise.all([
        trans.influencerCustomer.update({
          where: { id: superStockist.id },
          data: { totalStockOut: (superStockist.totalStockOut || 0) + toProcess.length },
        }),
        trans.influencerCustomer.update({
          where: { id: distributor.id },
          data: { totalStockIn: (distributor.totalStockIn || 0) + totalChildrenToDistributor },
        }),
      ]);

      return {
        superStockistName: superStockist.name || 'Super Stockist',
        distributorName: distributor.name,
        processedMasters: toProcess.map(c => c.couponCode),
        alreadySSOut,
        totalMastersTransferred: toProcess.length,
        totalChildrenTransferred: totalChildrenToDistributor,
        factoryToSSAutoStockIns: totalNewSSStockInFromFactory,
      };
    });

    return res.status(200).json({
      success: true,
      message: 'Verification + Stock Out completed successfully',
      ...result,
    });
  } catch (err) {
    const msg = (err?.message || '').toLowerCase();
    if (msg.includes('not found') || msg.includes('not approved') || msg.includes('wrong qr') || msg.includes('invalid qr') || msg.includes('not allowed to scan') || msg.includes('already scanned')) {
      return res.status(200).json({ success: false, message: err.message });
    }
    return next(err);
  }
};

export const ssAssignedDist = async (req, res, next) => {
  try {
    const { search} = req.query;
    const { id } = req.params;
    const limit = 15;

    const assigned = await prisma.infToInfAssign.findMany({
      where: { infId: Number(id), del: 0 },
      select: { assignedInfId: true }
    });

    const distributorIds = assigned.map(a => a.assignedInfId);

    if (distributorIds.length === 0) {
      return res.status(200).json({
        success: false,
        message: "No distributors assigned",
        result: []
      });
    }

    const whereCondition = {
      id: { in: distributorIds },
      type: 1,
      del: 0,
      ...(search && search.trim().length > 0 && {
        OR: [
          { name: { contains: search.trim() } },
          { companyName: { contains: search.trim() } },
          { mobileNo: { contains: search.trim() } },
          { uniqueId: { contains: search.trim() } }
        ]
      })
    };

    const users = await prisma.influencerCustomer.findMany({
      where: whereCondition,
      take: limit,
      orderBy: { companyName: 'asc' },
      select: {
        id: true,
        influencerType: true,
        companyName: true,
        name: true,
        mobileNo: true,
        uniqueId: true
      }
    });

    if (!users || users.length === 0) {
      return res.status(200).json({
        success: false,
        message: "Distributors not found",
        result: []
      });
    }

    return res.status(200).json({
      success: true,
      message: "Distributors List",
      result: users,
      pagination: {
        limit,
        total: distributorIds.length
      }
    }); 
  } catch (error) {
    console.error("Error fetching distributors:", error);
    return next(error);
  }
};

export const couponList = async (req, res, next) => {
  try {
    const { search } = req.query;
    const whereCondition = {
      ssStockOutFlag: 0,
      couponType: 'Master Box',
      del: false,
      ...(search && search.trim().length > 0 && {
        OR: [
          { couponCode: { contains: search.trim() } },
          { serial_no: { contains: search.trim() } }
        ]
      })
    };

    const coupon = await prisma.offerCoupon.findMany({
      where: whereCondition,
      take: 100,
    });

    if (!coupon || coupon.length === 0) {
      return res.status(200).json({
        success: false,
        message: "Coupon found",
        result: [],
      });
    }

    return res.status(200).json({
      success: true,
      message: `Coupon List`,
      result: coupon,
    });
  } catch (error) {
    console.error("Error fetching Coupon:", error);
    return next(error);
  }
};

export const ssList = async (req, res, next) => {
  try {
    const { search } = req.body;

    const whereCondition = {
      type: 5,
      del: 0,
      ...(search && search.trim().length > 0 && {
        OR: [
          { name: { contains: search.trim() } },
          { companyName: { contains: search.trim() } },
          { mobileNo: { contains: search.trim() } },
          { uniqueId: { contains: search.trim() } }
        ]
      })
    };

    const [users, factory] = await Promise.all([
      prisma.influencerCustomer.findMany({
        where: whereCondition,
        take: 15,
        orderBy: { companyName: "asc" },
        select: {
          id: true,
          influencerType: true,
          companyName: true,
          name: true,
          mobileNo: true,
          uniqueId: true
        }
      }),

      prisma.influencerCustomer.findFirst({
        where: { id: 39, type: 7, del: 0 },
        select: {
          id: true,
          name: true,
          mobileNo: true,
          companyName: true,
          influencerType: true,
          uniqueId: true
        }
      })
    ]);

    if (!users || users.length === 0) {
      return res.status(200).json({
        success: false,
        message: "Super Stockist not found",
        factory,
        result: [],
      });
    }

    return res.status(200).json({
      success: true,
      message: "Super Stockist List",
      factory,
      result: users,
    });

  } catch (error) {
    console.error("Error fetching super stockist:", error);
    return next(error);
  }
};

export const couponStartList = async (req, res, next) => {
  try {
    const { search } = req.body;

    const whereCondition = {
      del: false,
      factoryStockOutFlag: 0,
      couponType: 'Master Box',
      ...(search && search.trim().length > 0 && {
        OR: [
          { serial_no: { contains: search.trim() } },
        ]
      })
    };

    const coupon = await prisma.offerCoupon.findMany({
      where: whereCondition,
      take: 100,
      select: { serial_no: true }
    });

    if (!coupon || coupon.length === 0) {
      return res.status(200).json({
        success: false,
        message: "Coupon not found",
        result: [],
      });
    }

    return res.status(200).json({
      success: true,
      message: "Coupon List",
      result: coupon,
    });

  } catch (error) {
    console.error("Error fetching coupon:", error);
    return next(error);
  }
};

export const couponEndList = async (req, res, next) => {
  try {
    const { search, serial_no } = req.body;

    const extractParts = (code) => {
      const match = code.match(/^(.+?)(\d+)$/);
      return match ? [match[1], parseInt(match[2])] : [null, null];
    };

    const [prefixStart, numStart] = extractParts(serial_no);

    const normalizedPrefix = prefixStart.replace(/\s+/g, '');

    let productId = 0;
    if (normalizedPrefix === "BR-") productId = 1;
    if (normalizedPrefix === "CM-") productId = 2;

    const paddedNum = numStart.toString().padStart(4, "0");
    const serialFilter = `${prefixStart}${paddedNum}`;

    const whereCondition = {
      del: false,
      productId,
      factoryStockOutFlag: 0,
      couponType: 'Master Box',
      serial_no: { gte: serialFilter },
      ...(search && search.trim().length > 0 && {
        OR: [
          { serial_no: { contains: search.trim() } }
        ]
      })
    };

    const coupon = await prisma.offerCoupon.findMany({
      where: whereCondition,
      take: 100,
      select: { serial_no: true }
    });

    if (!coupon || coupon.length === 0) {
      return res.status(200).json({
        success: false,
        message: "Coupon not found",
        result: [],
      });
    }

    return res.status(200).json({
      success: true,
      message: "Coupon List",
      result: coupon,
    });

  } catch (error) {
    console.error("Error fetching coupon:", error);
    return next(error);
  }
};

export const factoryToSSStockOut = async (req, res, next) => {
  const { factoryId, ssId, couponStart, couponEnd } = req.body;

  if (!factoryId) return res.status(400).json({ success: false, message: "factoryId is required" });
  if (!ssId) return res.status(400).json({ success: false, message: "ssId is required" });
  if (!couponStart || !couponEnd)
    return res.status(400).json({ success: false, message: "couponStart & couponEnd are required" });

  // Extract prefix + numbers
  const extractParts = (code) => {
    const match = code.match(/^(.+?)(\d+)$/);
    return match ? [match[1], parseInt(match[2])] : [null, null];
  };

  const [prefixStart, numStart] = extractParts(couponStart);
  const [prefixEnd, numEnd] = extractParts(couponEnd);

  const normalizedPrefix = prefixStart.replace(/\s+/g, '');

  let productDetail = 0;
  if (normalizedPrefix === "BR-") productDetail = "Black Rose Kali Mehendi";
  if (normalizedPrefix === "CM-") productDetail = "Color Mate Powder";

  if (!prefixStart || !prefixEnd || prefixStart !== prefixEnd)
    return res.status(200).json({ success: false, message: "Invalid coupon prefix or format mismatch" });

  if (numStart > numEnd)
    return res.status(200).json({ success: false, message: "couponEnd must be greater than couponStart" });

  const serialList = [];
  for (let i = numStart; i <= numEnd; i++) {
    serialList.push(`${prefixStart}${i}`);
  }

  try {
    const result = await prisma.$transaction(async (trans) => {
      const [factory, ss] = await Promise.all([
        trans.influencerCustomer.findFirst({
          where: { id: factoryId, status: "Approved", type: 7 },
          select: { id: true, name: true, mobileNo: true, totalStockOut: true },
        }),
        trans.influencerCustomer.findFirst({
          where: { id: ssId, status: "Approved", type: 5 },
          select: { id: true, name: true, mobileNo: true, totalStockIn: true },
        }),
      ]);

      if (!factory) throw new Error("Factory not found or not approved");
      if (!ss) throw new Error("Super Stockist not found or not approved");

      const coupons = await trans.offerCoupon.findMany({
        where: { serial_no: { in: serialList }, del: false },
        select: { id: true, couponCode: true, serial_no: true, factoryStockOutFlag: true },
      });

      if (!coupons.length) throw new Error("No coupons found in given range");

      const alreadyDone = [];
      const toProcess = [];

      for (const c of coupons) {
        if (c.factoryStockOutFlag === 1) alreadyDone.push(c.couponCode);
        else toProcess.push(c);
      }

      if (!toProcess.length) {
        return {
          message: "All coupons already processed",
          processedCoupons: [],
          skippedCoupons: alreadyDone,
          totalProcessed: 0,
        };
      }

      const now = new Date();
      const ledgerBatch = [];
      const updateBatch = [];

      for (const c of toProcess) {
        ledgerBatch.push({
          date_created: now,
          influencer_id: factory.id,
          influencer_type: 7,
          influencer_name: factory.name,
          influencer_mobile: factory.mobileNo,
          transfer_to_id: ss.id,
          transfer_to_type: 5,
          transfer_to_name: ss.name,
          transfer_to_mobile: ss.mobileNo,
          prod_name: productDetail,
          stck_txn_rmrk: `Stock Out Master Box ${c.couponCode}`,
          coupon_code: c.couponCode,
          ledger_type: "Stock Out",
        });

        ledgerBatch.push({
          date_created: now,
          influencer_id: ss.id,
          influencer_type: 5,
          influencer_name: ss.name,
          influencer_mobile: ss.mobileNo,
          prod_name: productDetail,
          stck_txn_rmrk: `Stock In Master Box ${c.couponCode}`,
          coupon_code: c.couponCode,
          ledger_type: "Stock In",
        });

        updateBatch.push(
          trans.offerCoupon.update({
            where: { id: c.id },
            data: { factoryStockOutFlag: 1, stockInFlag: 1 },
          })
        );
      }

      if (ledgerBatch.length) await trans.ssStockLedger.createMany({ data: ledgerBatch });
      if (updateBatch.length) await Promise.all(updateBatch);

      await Promise.all([
        trans.influencerCustomer.update({
          where: { id: factory.id },
          data: { totalStockOut: factory.totalStockOut + toProcess.length },
        }),
        trans.influencerCustomer.update({
          where: { id: ss.id },
          data: { totalStockIn: ss.totalStockIn + toProcess.length },
        }),
      ]);

      return {
        factoryName: factory.name,
        ssName: ss.name,
        processedCoupons: toProcess.map((c) => c.couponCode),
        skippedCoupons: alreadyDone,
        totalProcessed: toProcess.length,
        totalSkipped: alreadyDone.length,
      };
    },{ timeout: 30000 });

    return res.status(200).json({ success: true, ...result });
  } catch (err) {
    const msg = (err?.message || "").toLowerCase();
    if (msg.includes("not found") || msg.includes("not approved") || msg.includes("invalid") || msg.includes("already"))
      return res.status(200).json({ success: false, message: err.message });

    return next(err);
  }
};