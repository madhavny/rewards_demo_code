import { prisma } from '@shared/config/database.js';
import { getLedgerBalanceInfluencer } from '@shared/helpers/commonHandler.js';
import { initiateEasebuzzTransfer } from '@shared/services/easebuzzService.js';
import { initiateSurepassTransfer } from '@shared/services/surepass.js';
import { verifyUpi } from '@shared/services/upiVerification.js';
import geoip from "geoip-lite";
import logger from '@shared/utilities/logger.js';
import dotenv from 'dotenv';
dotenv.config();

export const stckInChk = async (req, res, next) => {
  const { couponCode } = req.body;
  const { id } = req.user;

  if (!couponCode) {
    return res.status(400).json({ success: false, message: 'Coupon code is required' });
  }

  try {
    const result = await prisma.$transaction(async (trans) => {
      const [influencerData, coupon] = await Promise.all([
        trans.influencerCustomer.findFirst({
          where: { id: id, status: 'Approved' },
          select: { id: true, name: true, mobileNo: true, type: true },
        }),
        trans.offerCoupon.findFirst({
          where: { couponCode: couponCode, del: false },
          select: { id: true, couponType: true, productDetail: true, ssStockOutFlag: true, factoryStockOutFlag: true }
        })
      ]);

      if (!influencerData) {
        throw new Error('Influencer not found');
      }

      if (!coupon) {
        throw new Error('Wrong QR');
      }

      const influencerType = influencerData.type;

      if (influencerType === 3) {
        throw new Error('You are not allowed to scan (Box Coupon)');
      }

      if (coupon.couponType !== 'Master Box') {
        throw new Error('Invalid QR (Only Master Box coupons allowed for Inventory Scans)');
      }

      if (influencerType === 5 && coupon.factoryStockOutFlag === 0) {
        const factoryData = await trans.influencerCustomer.findFirst({
          where: { type: 7 },
          select: { id: true, name: true, mobileNo: true }
        });

        if (!factoryData) {
          throw new Error('Factory data not found');
        }

        const str = coupon.productDetail;
        const prodName = str.replace(/#PROD-\d+/g, "").trim();

        const factoryStockOut = {
          date_created: new Date(),
          influencer_id: factoryData.id,
          influencer_type: 7,
          influencer_name: factoryData.name,
          influencer_mobile: factoryData.mobileNo,
          transfer_to_id: influencerData.id,
          transfer_to_type: 5,
          transfer_to_name: influencerData.name,
          transfer_to_mobile: influencerData.mobileNo,
          prod_name: prodName,
          stck_txn_rmrk: `Stock Out Master Box ${couponCode}`,
          coupon_code: couponCode,
          ledger_type: 'Stock Out'
        };

        const ssStockIn = {
          date_created: new Date(),
          influencer_id: influencerData.id,
          influencer_type: 5,
          influencer_name: influencerData.name,
          influencer_mobile: influencerData.mobileNo,
          prod_name: prodName,
          stck_txn_rmrk: `Stock In Master Box ${couponCode}`,
          coupon_code: couponCode,
          ledger_type: 'Stock In'
        };

        await Promise.all([
          trans.ssStockLedger.create({ data: factoryStockOut }),
          trans.ssStockLedger.create({ data: ssStockIn }),
          trans.offerCoupon.update({
            where: { id: coupon.id },
            data: { factoryStockOutFlag: 1, stockInFlag: 1 }
          }),
          trans.influencerCustomer.update({
            where: { id: influencerData.id },
            data: { totalStockIn: { increment: 1 } }
          }),
          trans.influencerCustomer.update({
            where: { id: factoryData.id },
            data: { totalStockOut: { increment: 1 } }
          })
        ]);
      }

      if (influencerType === 7 && coupon.factoryStockOutFlag === 1) {
        throw new Error('Already Scanned (Stock Out Already Done)');
      }

      if (influencerType === 5 && coupon.ssStockOutFlag === 1) {
        throw new Error('Already Scanned (Stock Out Already Done)');
      }
    });

    return res.status(200).json({
      success: true,
      message: 'Verified !'
    });
  } catch (err) {
    const errorMessage = err.message.toLowerCase();
    if (errorMessage.includes('wrong qr') || errorMessage.includes('not found') || errorMessage.includes('invalid qr') || errorMessage.includes('already scanned') || errorMessage.includes('not allowed to scan')) {
      return res.status(200).json({
        success: false,
        message: err.message
      });
    }
    return next(err);
  }
};

export const ssStockOutScan = async (req, res, next) => {
  const { coupons = [], distributorId } = req.body;
  const { id, name } = req.user;

  if (!Array.isArray(coupons) || coupons.length === 0) {
    return res.status(400).json({ success: false, message: 'Coupons array is required' });
  }

  if (!distributorId) {
    return res.status(400).json({ success: false, message: 'Distributor Details Are Required For Stock Out' });
  }

  try {
    const result = await prisma.$transaction(async (trans) => {
      const [superStockistData, distData] = await Promise.all([
        trans.influencerCustomer.findFirst({
          where: { id: id, type: 5 },
          select: { id: true, mobileNo: true, totalStockOut: true },
        }),
        trans.influencerCustomer.findFirst({
          where: { id: distributorId, type: 1 },
          select: { id: true, name: true, mobileNo: true, totalStockIn: true },
        }),
      ]);

      if (!distData) throw new Error('Distributor not found');

      const masterCodes = coupons.map(c => c.name);

      const masterCoupons = await trans.offerCoupon.findMany({
        where: { couponCode: { in: masterCodes }, del: false },
        select: { id: true, couponCode: true, productId: true, serial_no: true },
      });

      const productIds = [...new Set(masterCoupons.map(c => c.productId))];
      const products = productIds.length > 0 ? await trans.masterProduct.findMany({
        where: { id: { in: productIds }, del: false },
        select: { id: true, productName: true },
      }) : [];
      const productMap = new Map(products.map(p => [p.id, p]));

      const stockLedgerEntries = [];
      const couponUpdates = [];
      let totalChildCount = 0;

      for (const master of masterCoupons) {
        const prod = productMap.get(master.productId);

        const childCount = await trans.offerCoupon.count({
          where: { serial_no: { startsWith: master.serial_no + "-" }, del: false },
        });
        totalChildCount += childCount;

        stockLedgerEntries.push({
          date_created: new Date(),
          influencer_id: superStockistData.id,
          influencer_type: 5,
          influencer_name: name,
          influencer_mobile: superStockistData.mobileNo,
          transfer_to_id: distData.id,
          transfer_to_type: 1,
          transfer_to_name: distData.name,
          transfer_to_mobile: distData.mobileNo,
          prod_name: prod?.productName || "Unknown Product",
          stck_txn_rmrk: `Stock Out Master Box ${master.couponCode}`,
          coupon_code: master.couponCode,
          ledger_type: 'Stock Out',
        });

        stockLedgerEntries.push({
          date_created: new Date(),
          influencer_id: distData.id,
          influencer_type: 1,
          influencer_name: distData.name,
          influencer_mobile: distData.mobileNo,
          prod_name: prod?.productName || "Unknown Product",
          stck_txn_rmrk: `Stock In Distributor (includes ${childCount} child coupons)`,
          coupon_code: master.couponCode,
          ledger_type: 'Stock In',
        });

        couponUpdates.push({
          where: { id: master.id },
          data: { ssStockOutFlag: 1 },
        });
      }

      if (stockLedgerEntries.length > 0) {
        await trans.ssStockLedger.createMany({ data: stockLedgerEntries });
      }

      await Promise.all(couponUpdates.map(update => trans.offerCoupon.update(update)));

      await trans.influencerCustomer.update({
        where: { id: superStockistData.id },
        data: { totalStockOut: (superStockistData.totalStockOut || 0) + masterCoupons.length },
      });

      await trans.influencerCustomer.update({
        where: { id: distData.id },
        data: { totalStockIn: (distData.totalStockIn || 0) + totalChildCount },
      });

      return {
        distributorName: distData.name,
        totalMasters: masterCoupons.length,
        totalChildren: totalChildCount,
      };
    },{ timeout: 30000 });

    return res.status(200).json({
      success: true,
      message: 'Stock Out completed successfully',
      ...result,
    });
  } catch (err) {
    const errorMessage = err.message.toLowerCase();
    if (errorMessage.includes('distributor not found')) {
      return res.status(200).json({ success: false, message: err.message });
    }
    return next(err);
  }
};

export const factoryStockOutScan = async (req, res, next) => {
  const { coupons = [], superStockistId } = req.body;
  const { id, name } = req.user;

  if (!Array.isArray(coupons) || coupons.length === 0) {
    return res.status(400).json({ success: false, message: 'Coupons array is required' });
  }

  if (!superStockistId) {
    return res.status(400).json({ success: false, message: 'Super Stockist Details Are Required For Stock Out' });
  }

  try {
    const result = await prisma.$transaction(async (trans) => {
      const [factoryData, superStockistData] = await Promise.all([
        trans.influencerCustomer.findFirst({
          where: { id: id, type: 7 },
          select: { id: true, type: true, mobileNo: true, totalStockOut: true },
        }),
        trans.influencerCustomer.findFirst({
          where: { id: superStockistId, type: 5 },
          select: { id: true, name: true, mobileNo: true, totalStockIn: true },
        }),
      ]);

      if (!superStockistData) {
        throw new Error('Super Stockist not found');
      }

      const masterCodes = coupons.map(coupon => coupon.name);

      const masterCoupons = await trans.offerCoupon.findMany({
        where: { couponCode: { in: masterCodes }, del: false },
        select: { id: true, couponCode: true, productId: true }
      });

      const productIds = [...new Set(masterCoupons.map(c => c.productId))];
      const products = productIds.length > 0 ? await trans.masterProduct.findMany({
        where: { id: { in: productIds }, del: false },
        select: { id: true, productName: true, productCode: true }
      }) : [];

      const productMap = new Map(products.map(p => [p.id, p]));

      const stockOutEntries = [];
      const stockInEntries = [];
      const couponUpdates = [];
      const processedCoupons = [];

      for (const master of masterCoupons) {
        const prod = productMap.get(master.productId);

        stockOutEntries.push({
          date_created: new Date(),
          influencer_id: factoryData.id,
          influencer_type: 7,
          influencer_name: name,
          influencer_mobile: factoryData.mobileNo,
          transfer_to_id: superStockistData.id,
          transfer_to_type: 5,
          transfer_to_name: superStockistData.name,
          transfer_to_mobile: superStockistData.mobileNo,
          prod_name: prod?.productName || "Unknown Product",
          stck_txn_rmrk: `Stock Out Master Box ${master.couponCode}`,
          coupon_code: master.couponCode,
          ledger_type: 'Stock Out'
        });

        stockInEntries.push({
          date_created: new Date(),
          influencer_id: superStockistData.id,
          influencer_type: 5,
          influencer_name: superStockistData.name,
          influencer_mobile: superStockistData.mobileNo,
          prod_name: prod?.productName || "Unknown Product",
          stck_txn_rmrk: `Stock In Master Box ${master.couponCode}`,
          coupon_code: master.couponCode,
          ledger_type: 'Stock In'
        });

        couponUpdates.push({
          where: { id: master.id },
          data: { factoryStockOutFlag: 1, stockInFlag: 1 }
        });

        processedCoupons.push({
          masterCode: master.couponCode,
          prodName: prod?.productName || "Unknown Product"
        });
      }

      if (stockOutEntries.length > 0) {
        await trans.ssStockLedger.createMany({ data: stockOutEntries });
      }
      if (stockInEntries.length > 0) {
        await trans.ssStockLedger.createMany({ data: stockInEntries });
      }

      await Promise.all(couponUpdates.map(update => trans.offerCoupon.update(update)));

      await trans.influencerCustomer.update({
        where: { id: factoryData.id },
        data: { totalStockOut: (factoryData.totalStockOut || 0) + masterCoupons.length }
      });

      await trans.influencerCustomer.update({
        where: { id: superStockistData.id },
        data: { totalStockIn: (superStockistData.totalStockIn || 0) + masterCoupons.length }
      });

      return {
        processedCoupons,
        superStockistName: superStockistData.name,
        totalMasters: masterCoupons.length
      };
    },{ timeout: 30000 });

    return res.status(200).json({
      success: true,
      message: 'Stock Out completed successfully',
      ...result
    });
  } catch (err) {
    const errorMessage = err.message.toLowerCase();
    if (errorMessage.includes('super stockist not found')) {
      return res.status(200).json({
        success: false,
        message: err.message
      });
    }
    return next(err);
  }
};

export const distributorsList = async (req, res, next) => {
  try {
    const { search } = req.body;
    const { id } = req.user;
    const limit = 15;

    const assigned = await prisma.infToInfAssign.findMany({
      where: { infId: id, del: 0 },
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
          { mobileNo: { contains: search.trim() } }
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

export const superStockistList = async (req, res, next) => {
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

    const users = await prisma.influencerCustomer.findMany({
      where: whereCondition,
      take: 15,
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
        message: "Super Stockist not found",
        result: [],
      });
    }

    return res.status(200).json({
      success: true,
      message: `Super Stockist List`,
      result: users,
    });
  } catch (error) {
    console.error("Error fetching super stockist:", error);
    return next(error);
  }
};

export const couponCodeScanDetail = async (req, res, next) => {
  const { couponCode } = req.body;
  const { id } = req.user;

  if (!couponCode) {
    return res.status(400).json({ success: false, message: 'Coupon code is required' });
  }

  try {
    const result = await prisma.$transaction(async (trans) => {
      const influencerData = await trans.influencerCustomer.findFirst({
        where: { id: id, status: 'Approved' },
        select: { id: true, name: true, type: true, totalScan: true, upiId: true, verifiedFlag: true },
      });

      if (!influencerData) throw new Error('Influencer not found');

      const coupon = await trans.offerCoupon.findFirst({
        where: { couponCode: couponCode, del: false },
        select: { id: true, productId: true, couponType: true, inf_point: true, couponMasterId: true }
      });

      if (!coupon) throw new Error('Wrong QR');

      let distData = null;
      if (coupon.couponMasterId != 0) {
        const masterCoupon = await trans.offerCoupon.findFirst({
          where: { id: coupon.couponMasterId, del: false },
          select: { couponCode: true }
        });
  
        distData = await trans.ssStockLedger.findFirst({
          where: { coupon_code: masterCoupon.couponCode, ledger_type: "Stock In", influencer_type: 1 },
          select: { influencer_id: true, influencer_name: true, influencer_mobile: true }
        });
      }

      const influencerType = influencerData.type;

      if (influencerType === 3 && coupon.couponType === 'Master Box') {
        throw new Error('Invalid QR (You Cannot Scan Box Coupon)');
      }
      if (influencerType === 1 && coupon.couponType === 'Item Box') {
        throw new Error('Invalid QR (You Cannot Scan Item Coupon)');
      }

      const scanQuery = influencerType === 3 ? { couponCode: couponCode } : { couponCode: couponCode, influencer_type_id: 1 };

      const scanned = await trans.influencerLedger.findFirst({
        where: scanQuery,
        select: { id: true }
      });

      if (scanned) throw new Error('Coupon Code Already Scanned');

      if (influencerType === 3 && !coupon.inf_point) {
        throw new Error('Reward Category Not Found');
      }

      const prod = await trans.masterProduct.findFirst({
        where: { id: coupon.productId, del: false },
        select: { productName: true, productCode: true },
      });

      const prodName = prod?.productName
        ? `${prod.productName}${prod.productCode ? ' - ' + prod.productCode : ''}`
        : 'Unknown Product';

      return {
        prodName,
        couponCode,
        couponPoint: coupon.inf_point,
        upi: influencerData.upiId,
        infName: influencerData.name,
        verifiedFlag: influencerData.verifiedFlag,
        distId: distData?.influencer_id || null,
        distName: distData?.influencer_name || null,
        distMobile: distData?.influencer_mobile || null
      };
    });

    return res.status(200).json({
      success: true,
      message: 'Scanned Successfully',
      ...result
    });
  } catch (err) {
    const errorMessage = err.message.toLowerCase();
    if (errorMessage.includes('wrong qr') || errorMessage.includes('scanned') || errorMessage.includes('not found') || errorMessage.includes('invalid qr')) {
      return res.status(200).json({ success: false, message: err.message });
    }
    return next(err);
  }
};

export const upiVerification = async (req, res, next) => {
  const { upiId } = req.body;
  const { id } = req.user;

  if (!upiId) {
    return res.status(400).json({
      success: false,
      message: "UPI ID is required",
    });
  }

  try {
    const result = await verifyUpi(upiId);
    const { data, status_code, success, message } = result || {};

    const logData = {
      influencerId: id,
      upiId: data?.upi_id || upiId,
      fullName: data?.full_name || null,
      message: message || "Unknown response",
      rawResponse: JSON.stringify(result),
    };

    if (success === true && data?.account_exists === true && status_code === 200) {
      const verificationFlagUpdate = await prisma.influencerCustomer.update({
        where: { id: Number(id) },
        data: { verifiedFlag: 1 },
      });

      await prisma.upiVerificationLog.create({
        data: { ...logData, status: "SUCCESS" },
      });

      return res.status(200).json({
        success: true,
        message: "UPI Verified Successfully",
        data: {
          upiId: data?.upi_id,
          infName: data?.full_name,
          exists: true,
          verifiedFlag: 1,
        },
        db_record: verificationFlagUpdate,
      });
    }

    await prisma.upiVerificationLog.create({
      data: { ...logData, status: "FAILED" },
    });

    return res.status(200).json({
      success: false,
      message: message || "Invalid UPI ID. For details kindly contact - 7303919854",
      data: {
        upiId: data?.upi_id || upiId,
        exists: false,
        verifiedFlag: 0,
      },
    });

  } catch (error) {
    console.error("UPI verification error:", error);

    await prisma.upiVerificationLog.create({
      data: {
        influencerId: id,
        upiId,
        status: "ERROR",
        message: error.message,
        rawResponse: JSON.stringify({ error: error.message, stack: error.stack }),
      },
    });

    return res.status(500).json({
      success: false,
      message: "Something went wrong while verifying UPI ID",
      error: error.message,
    });
  }
};

export const couponCodeScan = async (req, res, next) => {
  const { couponCode, upi, infName, distId, distName, distMobile } = req.body;
  const { id } = req.user;

  if (!couponCode) {
    return res.status(400).json({ success: false, message: 'Coupon code is required' });
  }

  try {
    let ip = req.headers['x-forwarded-for']?.split(',')[0] || req.socket.remoteAddress;

    if (ip?.startsWith("::ffff:")) {
      ip = ip.split("::ffff:")[1];
    }

    // Check if IP is private
    const isPrivate = ip.startsWith("10.") || ip.startsWith("192.168.") || ip.startsWith("172.16.");

    const geo = !isPrivate ? geoip.lookup(ip) : null;
    const location = geo ? `${geo.city || "Unknown"}, ${geo.region || "Unknown"}, ${geo.country || "Unknown"}` : isPrivate ? "Local Network" : "Unknown";

    // SECURITY: Check idempotency - prevent duplicate/concurrent requests
    const existingPayout = await prisma.payoutIdempotency.findFirst({
      where: { couponCode: couponCode }
    });

    if (existingPayout) {
      if (existingPayout.status === 'SUCCESS') {
        logger.warn(`DUPLICATE REQUEST BLOCKED: Already processed`, {
          userId: id,
          couponCode,
          existingTxnId: existingPayout.transactionId,
          severity: 'HIGH'
        });
        return res.status(200).json({
          success: false,
          message: 'This coupon has already been processed successfully',
          transactionId: existingPayout.transactionId
        });
      }

      if (existingPayout.status === 'PROCESSING') {
        const timeDiff = Date.now() - new Date(existingPayout.createdAt).getTime();
        if (timeDiff < 30000) { // 30 seconds
          logger.warn(`CONCURRENT REQUEST BLOCKED`, {
            userId: id,
            couponCode,
            processingFor: `${timeDiff}ms`
          });
          return res.status(200).json({
            success: false,
            message: 'Payment is already being processed. Please wait.'
          });
        }
      }
    }

    const result = await prisma.$transaction(async (trans) => {
      // Step 1: Create/update idempotency record with PROCESSING status
      await trans.payoutIdempotency.upsert({
        where: { couponCode: couponCode },
        create: {
          couponCode,
          influencerId: id,
          upiId: upi,
          amount: 0,
          status: 'PROCESSING',
          expiresAt: new Date(Date.now() + 60000)
        },
        update: {
          status: 'PROCESSING',
          expiresAt: new Date(Date.now() + 60000)
        }
      });
      const [influencerData, coupon, distData] = await Promise.all([
        trans.influencerCustomer.findFirst({
          where: { id: id },
          select: { id: true, name: true, type: true, influencerType: true, mobileNo: true, state: true, district: true, city: true, totalScan: true, upiId: true },
        }),
        trans.offerCoupon.findFirst({
          where: { couponCode: couponCode, del: false, scannedFlag: 0 },
          select: { id: true, productDetail: true, pointCategoryId: true, inf_point: true, couponType: true, productId: true, scannedFlag: true }
        }),
        distId ? trans.influencerCustomer.findFirst({
          where: { id: distId },
          select: { totalStockOut: true }
        }) : Promise.resolve(null)
      ]);

      if (!coupon) {
        await trans.payoutIdempotency.update({
          where: { couponCode },
          data: { status: 'FAILED', response: JSON.stringify({ error: 'Coupon not found' }) }
        });
        logger.warn(`SECURITY: Scan attempt with invalid/scanned coupon`, {
          userId: id,
          userName: influencerData?.name,
          couponCode,
          reason: 'Coupon not found or already scanned'
        });
        throw new Error("Coupon not found");
      }

      if (!coupon.inf_point) {
        await trans.payoutIdempotency.update({
          where: { couponCode },
          data: { status: 'FAILED', response: JSON.stringify({ error: 'Reward undefined' }) }
        });
        logger.warn(`SECURITY: Scan attempt with undefined reward`, {
          userId: id,
          couponCode,
          couponId: coupon.id
        });
        throw new Error("Cash reward not defined");
      }

      const influencerType = influencerData.type;

      if (influencerType === 3 && coupon.couponType === 'Master Box') {
        await trans.payoutIdempotency.update({
          where: { couponCode },
          data: { status: 'FAILED', response: JSON.stringify({ error: 'Invalid coupon type' }) }
        });
        logger.warn(`SECURITY: Retailer attempted to scan master box`, {
          userId: id,
          userName: influencerData.name,
          userType: influencerType,
          couponCode,
          couponType: coupon.couponType
        });
        throw new Error('Invalid QR (You Cannot Scan Box Coupon)');
      }
      if (influencerType === 1 && coupon.couponType === 'Item Box') {
        await trans.payoutIdempotency.update({
          where: { couponCode },
          data: { status: 'FAILED', response: JSON.stringify({ error: 'Invalid coupon type' }) }
        });
        logger.warn(`SECURITY: Distributor attempted to scan item box`, {
          userId: id,
          userName: influencerData.name,
          userType: influencerType,
          couponCode,
          couponType: coupon.couponType
        });
        throw new Error('Invalid QR (You Cannot Scan Item Coupon)');
      }

      const scanQuery = influencerType === 3
        ? { couponCode: couponCode }
        : { couponCode: couponCode, influencer_type_id: 1 };

      const alreadyScanned = await trans.influencerLedger.findFirst({
        where: scanQuery,
        select: { id: true }
      });

      if (alreadyScanned) {
        await trans.payoutIdempotency.update({
          where: { couponCode },
          data: { status: 'FAILED', response: JSON.stringify({ error: 'Already scanned' }) }
        });
        logger.warn(`SECURITY: Duplicate scan attempt detected`, {
          userId: id,
          userName: influencerData.name,
          userType: influencerType,
          couponCode,
          existingLedgerId: alreadyScanned.id,
          severity: 'HIGH'
        });
        throw new Error('Coupon Code Already Scanned');
      }

      if (coupon.scannedFlag === 1) {
        await trans.payoutIdempotency.update({
          where: { couponCode },
          data: { status: 'FAILED', response: JSON.stringify({ error: 'Already used' }) }
        });
        logger.warn(`SECURITY: Scan attempt on flagged coupon`, {
          userId: id,
          userName: influencerData.name,
          couponCode,
          scannedFlag: coupon.scannedFlag,
          severity: 'CRITICAL'
        });
        throw new Error('Coupon already used');
      }

      const upiId = upi;
      const scanPoints = coupon.inf_point;

      // Update idempotency with amount
      await trans.payoutIdempotency.update({
        where: { couponCode },
        data: { amount: scanPoints }
      });

      const str = coupon.productDetail;
      const prodName = str.replace(/#PROD-\d+/g, "").trim();

      const { balance: prevBal } = await getLedgerBalanceInfluencer(id);
      const newBalance = prevBal + scanPoints;

      const scanData = {
        dateCreated: new Date(),
        influencerId: id,
        influencerName: infName,
        influencer_mobile: influencerData.mobileNo,
        influencer_state: influencerData.state,
        influencer_district: influencerData.district,
        influencer_city: influencerData.city,
        influencer_type_id: influencerData.type,
        influencerType: influencerData.influencerType,
        transactionRemark: `Scanned Against Coupon Code ${couponCode} Claimed Rs - ${scanPoints}`,
        couponCode: couponCode,
        credit: scanPoints,
        balance: newBalance,
        upiId: upi,
        payoutStatus: 'PENDING',
        ip: ip,
        ipLocation: location
      };

      const savedScan = await trans.influencerLedger.create({ data: scanData });

      const txnId = `#TXN-${savedScan.id}`;

      // Update transaction ID in ledger
      await trans.influencerLedger.update({
        where: { id: savedScan.id },
        data: { trans_id: txnId },
      });

      // SECURITY FIX: Update scannedFlag BEFORE payment API call
      // This prevents double-spending if payment fails and transaction rolls back
      await trans.offerCoupon.update({
        where: { id: coupon.id },
        data: { scannedFlag: 1 },
      });

      logger.info(`Coupon marked as scanned before payment`, {
        userId: id,
        couponCode,
        couponId: coupon.id,
        txnId
      });

      return {
        savedScanId: savedScan.id,
        couponId: coupon.id,
        scanPoints,
        txnId,
        upiId,
        infName,
        influencerData,
        newBalance,
        distId,
        distName,
        distMobile,
        distData,
        prodName,
        couponCode
      };
    }, {
      timeout: 30000,
      isolationLevel: 'Serializable'
    });

    // SECURITY: Payment API called OUTSIDE transaction to avoid long-running transaction
    let payoutResponse;
    try {
      payoutResponse = await initiateEasebuzzTransfer({
        amount: result.scanPoints,
        upiId: result.upiId,
        name: result.infName
      });
    } catch (payoutError) {
      logger.error(`Payout API call failed`, {
        userId: id,
        couponCode: result.couponCode,
        amount: result.scanPoints,
        error: payoutError.message
      });

      await prisma.payoutIdempotency.update({
        where: { couponCode: result.couponCode },
        data: {
          status: 'FAILED',
          response: JSON.stringify({ error: payoutError.message })
        }
      });

      await prisma.influencerLedger.update({
        where: { id: result.savedScanId },
        data: {
          payoutStatus: 'FAILED',
          transactionRemark: `FAILED: ${payoutError.message}`
        }
      });

      return res.status(502).json({
        success: false,
        message: 'Payment gateway error. Please contact support.',
        transactionId: result.txnId
      });
    }

    let finalStatus = 'FAILED';
    let payoutUpdateData = {};

    if (payoutResponse.status === "SUCCESS") {
      finalStatus = 'SUCCESS';
      payoutUpdateData = {
        payoutStatus: 'SUCCESS',
        payoutTransactionId: payoutResponse.transactionId,
        payoutUniqueRequestNumber: payoutResponse.uniqueRequestNumber,
        payoutMethod: 'UPI',
        payoutBeneficiaryCode: payoutResponse.beneficiaryCode
      };

      logger.info(`Payment successful`, {
        userId: id,
        userName: result.infName,
        couponCode: result.couponCode,
        amount: result.scanPoints,
        txnId: result.txnId,
        payoutTxnId: payoutResponse.transactionId
      });
    } else if (payoutResponse.status === "INPROCESS") {
      finalStatus = 'PROCESSING';
      payoutUpdateData = {
        payoutStatus: 'PROCESSING',
        payoutTransactionId: payoutResponse.transactionId,
        payoutMethod: 'UPI'
      };

      logger.info(`Payment processing`, {
        userId: id,
        couponCode: result.couponCode,
        amount: result.scanPoints,
        txnId: result.txnId
      });
    } else {
      payoutUpdateData = {
        payoutStatus: 'FAILED',
        transactionRemark: `FAILED: Payment error - ${payoutResponse.message}`
      };

      logger.error(`Payment failed`, {
        userId: id,
        couponCode: result.couponCode,
        payoutError: payoutResponse.message
      });
    }

    // Update all records with final payment status
    await Promise.all([
      prisma.influencerLedger.update({
        where: { id: result.savedScanId },
        data: payoutUpdateData,
      }),
      prisma.payoutIdempotency.update({
        where: { couponCode: result.couponCode },
        data: {
          status: finalStatus,
          transactionId: payoutResponse.transactionId || null,
          response: JSON.stringify(payoutResponse)
        }
      }),
      prisma.influencerCustomer.update({
        where: { id: id },
        data: {
          totalScan: result.influencerData.totalScan + 1,
          totalEarnings: result.newBalance,
          upiId: result.upiId,
          name: result.infName,
          lastScanDate: new Date()
        },
      })
    ]);

    // Handle stock ledger if distributor info provided
    if (result.distId && result.distName && result.distMobile) {
      const stockOps = [
        prisma.ssStockLedger.create({
          data: {
            date_created: new Date(),
            influencer_id: result.distId,
            influencer_type: 1,
            influencer_name: result.distName,
            influencer_mobile: result.distMobile,
            transfer_to_id: id,
            transfer_to_type: 3,
            transfer_to_name: result.influencerData.name,
            transfer_to_mobile: result.influencerData.mobileNo,
            prod_name: result.prodName,
            stck_txn_rmrk: `Stock Out Child Coupon ${result.couponCode}`,
            coupon_code: result.couponCode,
            ledger_type: 'Stock Out'
          }
        })
      ];

      if (result.distData) {
        stockOps.push(
          prisma.influencerCustomer.update({
            where: { id: result.distId },
            data: {
              totalStockOut: (result.distData.totalStockOut || 0) + 1,
            },
          })
        );
      }

      await Promise.all(stockOps);
    }

    return res.status(200).json({
      success: true,
      message: 'Scanned Successfully',
      result: {
        couponPoint: result.scanPoints,
        txnId: result.txnId,
        upiId: result.upiId,
        payoutStatus: payoutResponse.status,
        payoutMessage: payoutResponse.message
      }
    });

  } catch (err) {
    // Update idempotency on error
    try {
      await prisma.payoutIdempotency.update({
        where: { couponCode },
        data: {
          status: 'FAILED',
          response: JSON.stringify({ error: err.message })
        }
      });
    } catch (cleanupErr) {
      logger.error('Failed to update idempotency on error', cleanupErr);
    }

    const errorMessage = err.message.toLowerCase();

    if (errorMessage.includes('coupon not found') || errorMessage.includes('not found')) {
      return res.status(200).json({
        success: false,
        message: err.message
      });
    }

    if (errorMessage.includes('already scanned') || errorMessage.includes('already used')) {
      return res.status(200).json({
        success: false,
        message: err.message
      });
    }

    if (errorMessage.includes('invalid qr') || errorMessage.includes('cannot scan')) {
      return res.status(200).json({
        success: false,
        message: err.message
      });
    }

    if (errorMessage.includes('reward not defined')) {
      return res.status(200).json({
        success: false,
        message: err.message
      });
    }

    return next(err);
  }
};

// export const couponCodeScan = async (req, res, next) => {
//   const { couponCode, upi, infName, distId, distName, distMobile } = req.body;
//   const { id } = req.user;

//   if (!couponCode) {
//     return res.status(400).json({ success: false, message: "Coupon code is required" });
//   }

//   try {
//     let ip = req.headers['x-forwarded-for']?.split(',')[0] || req.socket.remoteAddress;

//     if (ip?.startsWith("::ffff:")) {
//       ip = ip.split("::ffff:")[1];
//     }

//     // Check if IP is private
//     const isPrivate = ip.startsWith("10.") || ip.startsWith("192.168.") || ip.startsWith("172.16.");

//     const geo = !isPrivate ? geoip.lookup(ip) : null;
//     const location = geo ? `${geo.city || "Unknown"}, ${geo.region || "Unknown"}, ${geo.country || "Unknown"}` : isPrivate ? "Local Network" : "Unknown";

//     // === IDEMPOTENCY: Prevent double requests ===
//     const existingPayout = await prisma.payoutIdempotency.findFirst({ where: { couponCode } });
//     if (existingPayout) {
//       if (existingPayout.status === "SUCCESS") {
//         logger.warn(`DUPLICATE REQUEST BLOCKED: Already processed`, {
//           userId: id,
//           couponCode,
//           existingTxnId: existingPayout.transactionId,
//           severity: 'HIGH'
//         });
//         return res.status(200).json({
//           success: false,
//           message: "This coupon has already been processed successfully",
//           transactionId: existingPayout.transactionId
//         });
//       }
//       if (existingPayout.status === "PROCESSING") {
//         const timeDiff = Date.now() - new Date(existingPayout.createdAt).getTime();
//         if (timeDiff < 30000) {
//           logger.warn(`CONCURRENT REQUEST BLOCKED`, {
//             userId: id,
//             couponCode,
//             processingFor: `${timeDiff}ms`
//           });
//           return res.status(200).json({
//             success: false,
//             message: "Payment is already being processed. Please wait."
//           });
//         }
//       }
//     }

//     // === DATABASE TRANSACTION: Process Scan Logic ===
//     const result = await prisma.$transaction(async (trans) => {
//       await trans.payoutIdempotency.upsert({
//         where: { couponCode },
//         create: {
//           couponCode,
//           influencerId: id,
//           upiId: upi,
//           amount: 0,
//           status: "PROCESSING",
//           expiresAt: new Date(Date.now() + 60000)
//         },
//         update: {
//           status: "PROCESSING",
//           expiresAt: new Date(Date.now() + 60000)
//         }
//       });

//       const [influencerData, coupon, distData] = await Promise.all([
//         trans.influencerCustomer.findFirst({
//           where: { id },
//           select: { id: true, name: true, type: true, mobileNo: true, state: true, district: true, city: true, totalScan: true, upiId: true, influencerType: true }
//         }),
//         trans.offerCoupon.findFirst({
//           where: { couponCode, del: false, scannedFlag: 0 },
//           select: { id: true, productDetail: true, inf_point: true, couponType: true, productId: true, scannedFlag: true }
//         }),
//         distId ? trans.influencerCustomer.findFirst({ where: { id: distId }, select: { totalStockOut: true } }) : Promise.resolve(null)
//       ]);

//       if (!coupon) {
//         await trans.payoutIdempotency.update({
//           where: { couponCode },
//           data: { status: 'FAILED', response: JSON.stringify({ error: 'Coupon not found' }) }
//         });
//         logger.warn(`SECURITY: Scan attempt with invalid/scanned coupon`, {
//           userId: id,
//           userName: influencerData?.name,
//           couponCode,
//           reason: 'Coupon not found or already scanned'
//         });
//         throw new Error("Coupon not found");
//       }

//       if (!coupon.inf_point) {
//         await trans.payoutIdempotency.update({
//           where: { couponCode },
//           data: { status: 'FAILED', response: JSON.stringify({ error: 'Reward undefined' }) }
//         });
//         logger.warn(`SECURITY: Scan attempt with undefined reward`, {
//           userId: id,
//           couponCode,
//           couponId: coupon.id
//         });
//         throw new Error("Cash reward not defined");
//       }

//       const influencerType = influencerData.type;

//       if (influencerType === 3 && coupon.couponType === "Master Box") {
//         await trans.payoutIdempotency.update({
//           where: { couponCode },
//           data: { status: 'FAILED', response: JSON.stringify({ error: 'Invalid coupon type' }) }
//         });
//         logger.warn(`SECURITY: Retailer attempted to scan master box`, {
//           userId: id,
//           userName: influencerData.name,
//           userType: influencerType,
//           couponCode,
//           couponType: coupon.couponType
//         });
//         throw new Error("Invalid QR (You Cannot Scan Box Coupon)");
//       }

//       if (influencerType === 1 && coupon.couponType === "Item Box") {
//         await trans.payoutIdempotency.update({
//           where: { couponCode },
//           data: { status: 'FAILED', response: JSON.stringify({ error: 'Invalid coupon type' }) }
//         });
//         logger.warn(`SECURITY: Distributor attempted to scan item box`, {
//           userId: id,
//           userName: influencerData.name,
//           userType: influencerType,
//           couponCode,
//           couponType: coupon.couponType
//         });
//         throw new Error("Invalid QR (You Cannot Scan Item Coupon)");
//       }

//       // CRITICAL FIX: Check duplicate scans with influencer type check
//       const scanQuery = influencerType === 3
//         ? { couponCode: couponCode }
//         : { couponCode: couponCode, influencer_type_id: 1 };

//       const alreadyScanned = await trans.influencerLedger.findFirst({
//         where: scanQuery,
//         select: { id: true }
//       });

//       if (alreadyScanned) {
//         await trans.payoutIdempotency.update({
//           where: { couponCode },
//           data: { status: 'FAILED', response: JSON.stringify({ error: 'Already scanned' }) }
//         });
//         logger.warn(`SECURITY: Duplicate scan attempt detected`, {
//           userId: id,
//           userName: influencerData.name,
//           userType: influencerType,
//           couponCode,
//           existingLedgerId: alreadyScanned.id,
//           severity: 'HIGH'
//         });
//         throw new Error("Coupon Code Already Scanned");
//       }

//       if (coupon.scannedFlag === 1) {
//         await trans.payoutIdempotency.update({
//           where: { couponCode },
//           data: { status: 'FAILED', response: JSON.stringify({ error: 'Already used' }) }
//         });
//         logger.warn(`SECURITY: Scan attempt on flagged coupon`, {
//           userId: id,
//           userName: influencerData.name,
//           couponCode,
//           scannedFlag: coupon.scannedFlag,
//           severity: 'CRITICAL'
//         });
//         throw new Error("Coupon already used");
//       }

//       const scanPoints = coupon.inf_point;
//       await trans.payoutIdempotency.update({ where: { couponCode }, data: { amount: scanPoints } });

//       const str = coupon.productDetail;
//       const prodName = str.replace(/#PROD-\d+/g, "").trim();
//       const { balance: prevBal } = await getLedgerBalanceInfluencer(id);
//       const newBalance = prevBal + scanPoints;

//       const savedScan = await trans.influencerLedger.create({
//         data: {
//           dateCreated: new Date(),
//           influencerId: id,
//           influencerName: infName,
//           influencer_mobile: influencerData.mobileNo,
//           influencer_state: influencerData.state,
//           influencer_district: influencerData.district,
//           influencer_city: influencerData.city,
//           influencer_type_id: influencerData.type,
//           influencerType: influencerData.influencerType,
//           transactionRemark: `Scanned Against Coupon ${couponCode} Claimed Rs - ${scanPoints}`,
//           couponCode,
//           credit: scanPoints,
//           balance: newBalance,
//           upiId: upi,
//           payoutStatus: "PENDING",
//           ip: ip,
//           ipLocation: location
//         }
//       });

//       const txnId = `#TXN-${savedScan.id}`;
//       await trans.influencerLedger.update({ where: { id: savedScan.id }, data: { trans_id: txnId } });

//       // SECURITY FIX: Mark scanned before payment to prevent double-spending
//       await trans.offerCoupon.update({ where: { id: coupon.id }, data: { scannedFlag: 1 } });

//       logger.info(`Coupon marked as scanned before payment`, {
//         userId: id,
//         couponCode,
//         couponId: coupon.id,
//         txnId
//       });

//       return { coupon, scanPoints, upi, txnId, infName, influencerData, newBalance, distId, distName, distMobile, distData, prodName, couponCode, savedScanId: savedScan.id };
//     }, {
//       timeout: 15000,
//       isolationLevel: 'Serializable'
//     });

//     // === SUREPASS UPI TRANSFER (outside DB transaction) ===
//     let payoutResponse;
//     try {
//       payoutResponse = await initiateSurepassTransfer({
//         upi: result.upi,
//         amount: result.scanPoints,
//         beneficiary_name: result.infName,
//         mobile_number: result.influencerData.mobileNo
//       });
//     } catch (payoutError) {
//       logger.error(`Payout API call failed`, {
//         userId: id,
//         couponCode: result.couponCode,
//         amount: result.scanPoints,
//         error: payoutError.message
//       });

//       await prisma.payoutIdempotency.update({
//         where: { couponCode: result.couponCode },
//         data: { status: "FAILED", response: JSON.stringify({ error: payoutError.message }) }
//       });

//       await prisma.influencerLedger.update({
//         where: { id: result.savedScanId },
//         data: { payoutStatus: "FAILED", transactionRemark: `FAILED: ${payoutError.message}` }
//       });

//       return res.status(502).json({
//         success: false,
//         message: "Payment gateway error. Please contact support.",
//         transactionId: result.txnId
//       });
//     }

//     // === Update payout records based on SurePass response ===
//     const status = payoutResponse?.data?.status || payoutResponse.status || "FAILED";
//     const transactionId = payoutResponse?.data?.transaction_id || payoutResponse.transaction_id || null;
//     const urnId = payoutResponse?.data?.reference_id || payoutResponse.reference_id || null;
//     const message = payoutResponse?.message || "Transaction processed";

//     const payoutStatusMap = {
//       SUCCESS: "SUCCESS",
//       COMPLETED: "SUCCESS",
//       PROCESSING: "PROCESSING",
//       INPROCESS: "PROCESSING",
//       FAILED: "FAILED"
//     };

//     const finalStatus = payoutStatusMap[status] || "FAILED";

//     if (finalStatus === "SUCCESS") {
//       logger.info(`Payment successful`, {
//         userId: id,
//         userName: result.infName,
//         couponCode: result.couponCode,
//         amount: result.scanPoints,
//         txnId: result.txnId,
//         payoutTxnId: transactionId,
//         payoutUniqueRequestNumber: urnId
//       });
//     } else if (finalStatus === "PROCESSING") {
//       logger.info(`Payment processing`, {
//         userId: id,
//         couponCode: result.couponCode,
//         amount: result.scanPoints,
//         txnId: result.txnId
//       });
//     } else {
//       logger.error(`Payment failed`, {
//         userId: id,
//         couponCode: result.couponCode,
//         payoutError: message
//       });
//     }

//     await Promise.all([
//       prisma.influencerLedger.update({
//         where: { id: result.savedScanId },
//         data: {
//           payoutStatus: finalStatus,
//           payoutTransactionId: transactionId,
//           payoutUniqueRequestNumber: urnId,
//           payoutMethod: "UPI",
//           transactionRemark: `${finalStatus}: ${message}`
//         }
//       }),
//       prisma.payoutIdempotency.update({
//         where: { couponCode: result.couponCode },
//         data: {
//           status: finalStatus,
//           transactionId,
//           response: JSON.stringify(payoutResponse)
//         }
//       }),
//       prisma.influencerCustomer.update({
//         where: { id },
//         data: {
//           totalScan: result.influencerData.totalScan + 1,
//           totalEarnings: result.newBalance,
//           upiId: result.upi,
//           name: result.infName,
//           lastScanDate: new Date()
//         }
//       })
//     ]);

//     // === Optional Distributor Stock Ledger ===
//     if (result.distId && result.distName && result.distMobile) {
//       const stockOps = [
//         prisma.ssStockLedger.create({
//           data: {
//             date_created: new Date(),
//             influencer_id: result.distId,
//             influencer_type: 1,
//             influencer_name: result.distName,
//             influencer_mobile: result.distMobile,
//             transfer_to_id: id,
//             transfer_to_type: 3,
//             transfer_to_name: result.influencerData.name,
//             transfer_to_mobile: result.influencerData.mobileNo,
//             prod_name: result.prodName,
//             stck_txn_rmrk: `Stock Out Child Coupon ${result.couponCode}`,
//             coupon_code: result.couponCode,
//             ledger_type: "Stock Out"
//           }
//         })
//       ];

//       if (result.distData) {
//         stockOps.push(
//           prisma.influencerCustomer.update({
//             where: { id: result.distId },
//             data: { totalStockOut: (result.distData.totalStockOut || 0) + 1 }
//           })
//         );
//       }

//       await Promise.all(stockOps);
//     }

//     return res.status(200).json({
//       success: true,
//       message: "Scanned Successfully",
//       result: {
//         couponPoint: result.scanPoints,
//         txnId: result.txnId,
//         upiId: result.upi,
//         payoutStatus: finalStatus,
//         payoutMessage: message
//       }
//     });

//   } catch (err) {
//     // Update idempotency on error with proper error handling
//     try {
//       await prisma.payoutIdempotency.update({
//         where: { couponCode },
//         data: {
//           status: 'FAILED',
//           response: JSON.stringify({ error: err.message })
//         }
//       });
//     } catch (cleanupErr) {
//       logger.error('Failed to update idempotency on error', cleanupErr);
//     }

//     const errorMessage = err.message.toLowerCase();

//     if (errorMessage.includes('coupon not found') || errorMessage.includes('not found')) {
//       return res.status(200).json({
//         success: false,
//         message: err.message
//       });
//     }

//     if (errorMessage.includes('already scanned') || errorMessage.includes('already used')) {
//       return res.status(200).json({
//         success: false,
//         message: err.message
//       });
//     }

//     if (errorMessage.includes('invalid qr') || errorMessage.includes('cannot scan')) {
//       return res.status(200).json({
//         success: false,
//         message: err.message
//       });
//     }

//     if (errorMessage.includes('reward not defined')) {
//       return res.status(200).json({
//         success: false,
//         message: err.message
//       });
//     }

//     return next(err);
//   }
// };

export const couponScanList = async (req, res) => {
  try {
    const { id, type } = req.user;
    let couponScanList = [];

    if (type === 5 || type === 7 || type === 1) {
      const result = await prisma.ssStockLedger.findMany({
        where: { influencer_id: id },
        select: {
          id: true,
          ledger_type: true,
          date_created: true,
          coupon_code: true,
          stck_txn_rmrk: true,
          prod_name: true,
          transfer_to_name: true,
        },
        orderBy: { id: 'desc' },
        take: 15
      });

      couponScanList = result.map((data) => ({
        id: data.id,
        credit: data.ledger_type,
        dateCreated: data.date_created,
        couponCode: data.coupon_code,
        transactionRemark: data.stck_txn_rmrk,
        transferToName: data.transfer_to_name,
        productName: data.prod_name
      }));
    } else {
      const result = await prisma.influencerLedger.findMany({
        where: { influencerId: id },
        select: {
          id: true,
          trans_id: true,
          credit: true,
          balance: true,
          dateCreated: true,
          couponCode: true,
          transactionRemark: true,
          prod_name: true
        },
        orderBy: { id: 'desc' },
        take: 15
      });

      couponScanList = result.map((data) => ({
        id: data.id,
        trans_id: data.trans_id,
        credit: data.credit,
        balance: data.balance,
        dateCreated: data.dateCreated,
        couponCode: data.couponCode,
        transactionRemark: data.transactionRemark,
        productName: data.prod_name
      }));
    }

    return res.status(200).json({
      success: true,
      message: couponScanList.length > 0 ? 'Success' : 'No data Found',
      result: couponScanList,
    });
  } catch (error) {
    console.error('Error in couponScanList:', error);
    return res.status(500).json({
      success: false,
      message: 'Server Error',
    });
  }
};