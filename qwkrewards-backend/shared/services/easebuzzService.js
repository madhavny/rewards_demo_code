import axios from "axios";
import crypto from "crypto";
import dotenv from "dotenv";
dotenv.config();

// Generate SHA-512 Hash for Easebuzz Wire API (UPI transfer)
function generateWireHash({ key, upiHandle, uniqueRequestNumber, amount, salt }) {
  const ifscPart = ""; // IFSC missing in Upi case
  const account = ""; // Account number missing in Upi case
  const hashString = `${key}|${account}|${ifscPart}|${upiHandle}|${uniqueRequestNumber}|${amount}|${salt}`;
  // SECURITY FIX: Removed console.log - never log sensitive payment data
  return crypto.createHash("sha512").update(hashString).digest("hex");
}

// Initiate UPI Payout via Easebuzz Wire API
export async function initiateEasebuzzTransfer({ amount, upiId, name }) {
  const url = `${process.env.EASEBUZZ_BASE_URL}/api/v1/quick_transfers/initiate/`;
  const wireApiKey = process.env.EASEBUZZ_WIRE_API_KEY;
  const wireApiSalt = process.env.EASEBUZZ_WIRE_API_SALT;
  const virtualAccountNumber = process.env.EASEBUZZ_VIRTUAL_ACCOUNT;

const randomHex = crypto.randomBytes(8).toString("hex");
const uniqueRequestNumber = `REQ${Date.now()}${randomHex}`;

  const authHash = generateWireHash({
    key: wireApiKey,
    upiHandle: upiId,
    uniqueRequestNumber,
    amount: amount.toString(),
    salt: wireApiSalt
  });

  // Payload for Easebuzz
  const payload = {
    key: wireApiKey,
    virtual_account_number: virtualAccountNumber,
    beneficiary_type: "upi",
    beneficiary_name: name,
    upi_handle: upiId,
    unique_request_number: uniqueRequestNumber,
    payment_mode: "UPI",
    amount: parseFloat(amount)
  };

  const headers = {
    "Accept": "application/json",
    "Authorization": authHash,
    "Content-Type": "application/json",
    "WIRE-API-KEY": wireApiKey
  };

  try {
    // SECURITY FIX: Removed console.log - sensitive payment data should never be logged
    // Use logger with appropriate level for debugging in development only

    const { data } = await axios.post(url, payload, { headers });

    // SECURITY FIX: Removed response logging - contains sensitive transaction data

    if (data.success === true) {
      const transferRequest = data.data?.transfer_request;

      return {
        status: "SUCCESS",
        message: "UPI transfer initiated successfully",
        transactionId: transferRequest?.id || null,
        uniqueRequestNumber: transferRequest?.unique_request_number || uniqueRequestNumber,
        beneficiaryCode: transferRequest?.beneficiary_id || null,
        transferStatus: transferRequest?.status || "accepted",
        amount: transferRequest?.amount || amount,
        currency: transferRequest?.currency || "INR",
        paymentMode: transferRequest?.payment_mode || "UPI",
        serviceCharge: transferRequest?.service_charge || 0,
        gstAmount: transferRequest?.gst_amount || 0,
        transferDate: transferRequest?.transfer_date || new Date().toISOString()
      };
    } else {
      return {
        status: "FAILED",
        message: data.message || "UPI transfer failed",
        error: data.error || data
      };
    }

  } catch (error) {
    const errorData = error.response?.data;

    // Hash mismatch case
    if (errorData?.message?.toLowerCase().includes('hash mismatch') || errorData?.message?.toLowerCase().includes('invalid hash')) {
      // SECURITY FIX: Never log API keys or sensitive auth data
      return {
        status: "FAILED",
        message: "Authentication failed - Hash mismatch. Please check API credentials.",
        error: "HASH_MISMATCH"
      };
    }

    // Processing / INPROCESS
    if (errorData?.message?.toLowerCase().includes('processing') || errorData?.message?.toLowerCase().includes('pending') || errorData?.message?.toLowerCase().includes('accepted')) {
      return {
        status: "INPROCESS",
        message: errorData.message || "Transfer is being processed",
        transactionId: errorData?.data?.transfer_request?.id || null,
        uniqueRequestNumber: uniqueRequestNumber
      };
    }

    return {
      status: "FAILED",
      message: errorData?.message || "UPI transfer API failed",
      error: errorData || error.message
    };
  }
}