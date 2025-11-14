import axios from "axios";

const SUREPASS_API_URL = "https://kyc-api.surepass.io/api/v1/bank-verification/upi-verification";
const SUREPASS_TOKEN = process.env.SUREPASS_API_KEY;

export const verifyUpi = async (upiId) => {
  try {
    const response = await axios.post(
      SUREPASS_API_URL,
      { upi_id: upiId },
      {
        headers: {
          "Authorization": `Bearer ${SUREPASS_TOKEN}`,
          "Content-Type": "application/json",
        },
        
        validateStatus: () => true,
      }
    );

    return response.data;

  } catch (error) {
    console.error("Surepass UPI Verification Error:", error.response?.data || error.message);

    return {
      success: false,
      status_code: error.response?.status || 500,
      message: error.response?.data?.message || "UPI verification failed",
      data: {
        account_exists: false,
        upi_id: upiId,
      },
    };
  }
};
