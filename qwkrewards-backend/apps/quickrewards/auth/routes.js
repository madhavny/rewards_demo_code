import express from 'express';
import rateLimit from 'express-rate-limit';
import { getUserDetail, registerUser, verifyOtp, requestOtp, getPincodeDetails, getQrScanOffers } from './index.js';
import { registrationSchema, verifyOtpSchema, getPincodeSchema } from './schema.js';
import { validate } from '@shared/middlewares/validate.middleware.js';
import { asyncHandler } from '@shared/helpers/asyncHandler.js'
import { payloadCheck } from '@shared/helpers/commonHandler.js';
import { verifyToken } from '@shared/middlewares/auth.middleware.js';
import { validateNonce } from '@shared/middlewares/nonce.middleware.js';

const router = express.Router();

// Rate limiter for OTP requests to prevent abuse
const otpLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // Max 5 OTP requests per 15 minutes per IP
    message: { success: false, message: 'Too many OTP requests. Please try again after 15 minutes.' },
    standardHeaders: true,
    legacyHeaders: false,
});

// Rate limiter for OTP verification attempts
const verifyOtpLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 10, // Max 10 attempts per 15 minutes per IP
    message: { success: false, message: 'Too many verification attempts. Please try again later.' },
    standardHeaders: true,
    legacyHeaders: false,
});

router.get(
    '/getQrScanOffers',
    verifyToken,
    asyncHandler(getQrScanOffers)
);

router.post(
    '/requestOtp',
    otpLimiter,
    asyncHandler(requestOtp)
)

router.post(
    '/verifyOtp',
    verifyOtpLimiter,
    payloadCheck(verifyOtp),
    validate(verifyOtpSchema),
    asyncHandler(verifyOtp)
);

router.post(
    '/registerUser',
    payloadCheck(registerUser),
    validate(registrationSchema),
    asyncHandler(registerUser)
);

router.get(
    '/getUserDetail',
    verifyToken,
    asyncHandler(getUserDetail)
);

router.post(
    '/getPincodeDetails',
    payloadCheck(getPincodeDetails),
    validate(getPincodeSchema),
    asyncHandler(getPincodeDetails)
);

export default router;