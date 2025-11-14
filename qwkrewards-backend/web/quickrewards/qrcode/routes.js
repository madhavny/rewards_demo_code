import express from 'express';
import { qrCodeData, qrStatusChange, resetFailedPayments, resetAllFailedPayments, ssStockOutManual, ssAssignedDist, couponList, ssList, couponStartList, couponEndList, factoryToSSStockOut } from './index.js';
import { verifyToken } from '@shared/middlewares/auth.middleware.js';
import { asyncHandler } from '@shared/helpers/asyncHandler.js'
import { payloadCheck } from '@shared/helpers/commonHandler.js';


const router = express.Router();

router.get(
    '/qrCodeData',
    verifyToken,
    asyncHandler(qrCodeData)
);

router.post(
    '/qrStatusChange',
    verifyToken,
    payloadCheck(qrStatusChange),
    asyncHandler(qrStatusChange)
);

router.post(
    '/resetFailedPayments',
    verifyToken,
    payloadCheck(resetFailedPayments),
    asyncHandler(resetFailedPayments)
);

router.post(
    '/resetAllFailedPayments',
    verifyToken,
    payloadCheck(resetAllFailedPayments),
    asyncHandler(resetAllFailedPayments)
);

router.post(
    '/ssStockOutManual',
    verifyToken,
    payloadCheck(ssStockOutManual),
    asyncHandler(ssStockOutManual)
);

router.get(
    '/ssAssignedDist/:id',
    verifyToken,
    asyncHandler(ssAssignedDist)
);

router.get(
    '/couponList',
    verifyToken,
    asyncHandler(couponList)
);

router.post(
    '/ssList',
    verifyToken,
    payloadCheck(ssList),
    asyncHandler(ssList)
);

router.post(
    '/couponStartList',
    verifyToken,
    payloadCheck(couponStartList),
    asyncHandler(couponStartList)
);

router.post(
    '/couponEndList',
    verifyToken,
    payloadCheck(couponEndList),
    asyncHandler(couponEndList)
);

router.post(
    '/factoryToSSStockOut',
    verifyToken,
    payloadCheck(factoryToSSStockOut),
    asyncHandler(factoryToSSStockOut)
);

export default router;