import express from 'express';
import { influencerList, addInfluencer,updateUpiId, updateInfluencer, updateSupportNumber, influencerDetail, influencerLedger, ssDistAssign, distList } from './index.js';
import { verifyToken } from '@shared/middlewares/auth.middleware.js';
import { asyncHandler } from '@shared/helpers/asyncHandler.js'
import { payloadCheck } from '@shared/helpers/commonHandler.js';

const router = express.Router();

router.post(
    '/influencerList',
    verifyToken,
    payloadCheck(influencerList),
    asyncHandler(influencerList)
);

router.post(
    '/addInfluencer',
    verifyToken,
    payloadCheck(addInfluencer),
    asyncHandler(addInfluencer)
);

router.post(
    '/updateUpiId',
    verifyToken,
    payloadCheck(updateUpiId),
    asyncHandler(updateUpiId)
);

router.post(
    '/updateInfluencer',
    verifyToken,
    payloadCheck(updateInfluencer),
    asyncHandler(updateInfluencer)
);

router.post(
    '/updateSupportNumber/:id',
    verifyToken,
    payloadCheck(updateSupportNumber),
    asyncHandler(updateSupportNumber)
);

router.get(
    '/influencerDetail/:id',
    verifyToken,
    asyncHandler(influencerDetail)
);

router.post(
    '/influencerLedger',
    verifyToken,
    payloadCheck(influencerLedger),
    asyncHandler(influencerLedger)
);

router.post(
    '/ssDistAssign/:id',
    verifyToken,
    payloadCheck(ssDistAssign),
    asyncHandler(ssDistAssign)
);

router.get(
    '/distList',
    verifyToken,
    asyncHandler(distList)
);

export default router;