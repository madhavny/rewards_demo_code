import express from 'express';
import { leftNavigationCount, getInfluencerNetwork, getAssignUserModule, totalScansAndEarns, monthlyRetailerReport } from './index.js';
import { verifyToken } from '@shared/middlewares/auth.middleware.js';
import { asyncHandler } from '@shared/helpers/asyncHandler.js'
import { payloadCheck } from '@shared/helpers/commonHandler.js';

const router = express.Router();

router.get(
    '/leftNavigationCount',
    verifyToken,
    asyncHandler(leftNavigationCount)
);

router.get(
    '/getInfluencerNetwork',
    verifyToken,
    asyncHandler(getInfluencerNetwork)
);

router.get(
    '/getAssignUserModule',
    verifyToken,
    asyncHandler(getAssignUserModule)
);

router.get(
    '/totalScansAndEarns',
    verifyToken,
    asyncHandler(totalScansAndEarns)
);

router.post(
    '/monthlyRetailerReport',
    verifyToken,
    payloadCheck(monthlyRetailerReport),
    asyncHandler(monthlyRetailerReport)
);

export default router;