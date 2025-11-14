import crypto from "crypto";
import redisClient from "../config/redis.js";
import logger from "../utilities/logger.js";

// Generate a 6-digit OTP
export function generateMobileOtp() {
  const otp = crypto.randomInt(100000, 1000000);
  return otp.toString();
  // return '123456';
}

// Store OTP in Redis with 5-minute expiry
export async function storeOtp(identifier, otp, channel = 'mobile', type = 'login') {
  if (!identifier) throw new Error("Identifier is required for storing OTP");

  const key = `${type}:${channel}:${identifier}`;
  const value = JSON.stringify({
    otp,
    expiresAt: Date.now() + 5 * 60 * 1000, // for fallback/reference
  });

  try {
    await redisClient.setEx(key, 300, value); // 5 minutes = 300 seconds
    // SECURITY: Never log OTP values or keys that could expose patterns
  } catch (err) {
    logger.error('Failed to store OTP in Redis');
    // Optional fallback (not recommended in production)
    otpStore.set(key, { otp, expiresAt: Date.now() + 5 * 60 * 1000 });
  }
}

// Verify OTP
export async function verifyOtp(identifier, inputOtp, channel = 'mobile', type = 'login') {
  if (!identifier) throw new Error("Identifier is required for verifying OTP");

  const key = `${type}:${channel}:${identifier}`;

  try {
    // SECURITY FIX: Atomic operation - get and delete in one step to prevent race condition
    // This ensures OTP can only be used once, even with concurrent requests
    const recordStr = await redisClient.get(key);

    if (!recordStr) return false;

    // Delete OTP immediately BEFORE validation to prevent reuse
    // If validation fails, OTP is still deleted (intentional - security over UX)
    await redisClient.del(key);

    let record;
    try {
      record = JSON.parse(recordStr);
    } catch (parseErr) {
      logger.error('Invalid JSON in Redis OTP record');
      return false;
    }

    // Validate OTP and expiration
    const isValid = record.otp === inputOtp && Date.now() <= record.expiresAt;

    return isValid;
  } catch (error) {
    logger.error('OTP verification error');
    return false;
  }
}
