import express from 'express';
import rateLimit from 'express-rate-limit';
import { couponCodeScan, couponScanList, couponCodeScanDetail, distributorsList, stckInChk, ssStockOutScan, superStockistList, factoryStockOutScan, upiVerification } from './index.js';
import { verifyToken } from '@shared/middlewares/auth.middleware.js';
import { asyncHandler } from '@shared/helpers/asyncHandler.js'
import { payloadCheck } from '@shared/helpers/commonHandler.js';
import { sanitizeCouponCode, sanitizeUpiId, sanitizeName, validateSanitization } from '@shared/middlewares/sanitize.middleware.js';

const router = express.Router();

// Rate limiter specifically for scan operations
const scanLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 30, // Max 30 scan requests per minute per IP
    message: { success: false, message: 'Too many scan requests. Please try again later.' },
    standardHeaders: true,
    legacyHeaders: false,
});

router.post(
    '/stckInChk',
    verifyToken,
    payloadCheck(stckInChk),
    asyncHandler(stckInChk)
);

router.post(
    '/ssStockOutScan',
    verifyToken,
    payloadCheck(ssStockOutScan),
    asyncHandler(ssStockOutScan)
);

router.post(
    '/factoryStockOutScan',
    verifyToken,
    payloadCheck(factoryStockOutScan),
    asyncHandler(factoryStockOutScan)
);

router.post(
    '/distributorsList',
    verifyToken,
    payloadCheck(distributorsList),
    asyncHandler(distributorsList)
);

router.post(
    '/superStockistList',
    verifyToken,
    payloadCheck(superStockistList),
    asyncHandler(superStockistList)
);

router.post(
    '/upiVerification',
    verifyToken,
    payloadCheck(upiVerification),
    asyncHandler(upiVerification)
);

router.post(
    '/couponCodeScanDetail',
    verifyToken,
    scanLimiter,
    sanitizeCouponCode,
    validateSanitization,
    payloadCheck(couponCodeScanDetail),
    asyncHandler(couponCodeScanDetail)
);

router.post(
    '/couponCodeScan',
    verifyToken,
    scanLimiter,
    sanitizeCouponCode,
    sanitizeUpiId,
    sanitizeName('infName'),
    validateSanitization,
    payloadCheck(couponCodeScan),
    asyncHandler(couponCodeScan)
);

router.get(
    '/couponScanList',
    verifyToken,
    asyncHandler(couponScanList)
);
 
export default router;
