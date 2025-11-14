import axios from "axios";

const SUREPASS_PAYOUT_URL = "https://superflow.surepass.io/api/v1/payouts/initiate-payout";
const SUREPASS_TOKEN = process.env.SUREPASS_BEARER_TOKEN;

export const initiateSurepassTransfer = async ({ upi, amount, beneficiary_name, mobile_number }) => {
  try {
    const response = await axios.post(
      SUREPASS_PAYOUT_URL,
      {
        amount: String(amount),
        upi,
        beneficiary_name,
        mobile_number,
        payment_mode: "upi",
      },
      {
        headers: {
          "Authorization": `Bearer ${SUREPASS_TOKEN}`,
          "Content-Type": "application/json",
        },
      }
    );

    return response.data;

  } catch (error) {
    console.error("SurePass UPI Transfer Error:", error.response?.data || error.message);
    throw new Error(error.response?.data?.message || "UPI transfer failed");
  }
};
