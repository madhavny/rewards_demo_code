import React, { useEffect, useState, useRef } from "react";
import {
  X,
  Camera,
  Loader2,
  CheckCircle2,
  ScanQrCodeIcon,
  RectangleEllipsis,
} from "lucide-react";
import BarcodeScannerComponent from "react-qr-barcode-scanner";
import { useGetCuponDataMutation } from "../../store/services/getCuponCodeDetail";
import { showToast } from "../Toast/showToast";
import { useNavigate } from "react-router-dom";
import { useCouponCodeScanMutation } from "../../store/services/couponCodeScan";
import { useDispatch, useSelector } from "react-redux";
import { clearQR, setQR } from "../../store/feature/qrSlice";
import { stockInFlag } from "../../store/feature/stockFlagSlice";
import { useUpiVerificationMutation } from "../../store/services/upiVerification";
const Scanner = ({ onClose, userType }) => {
  const navigate = useNavigate();
  const lastScannedRef = useRef(null);
  const dispatch = useDispatch();
  const [data, setData] = useState(null);
  const [upiId, setUpiId] = useState("");
  const [infName, setInfName] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [verifiedFlag, setVerifiedFlag] = useState();
  const [facingMode] = useState("environment");
  const [getCuponCode, { isLoading: detailLoading, isSuccess }] =
    useGetCuponDataMutation();
  const [
    scanCouponCode,
    { isSuccess: PaymentApiSuccess, isLoading: isPaymentLoading },
  ] = useCouponCodeScanMutation();
  const [
    upiVerification,
    { isSuccess: upiVerified, isLoading: isUpiVerificationLoading },
  ] = useUpiVerificationMutation();
  const qrFromRedux = useSelector((state) => state.qr.scannedQR);
  const stockFlag = useSelector((state) => state.stock.stockFlag);
  const stockType = useSelector((state) => state.stock.stockOutButton);
  const role = sessionStorage.getItem("role");
  const didRun = useRef(false);
  useEffect(() => {
    const clearQR = () => {
      dispatch(clearQR());
    };
    window.addEventListener("beforeunload", clearQR);
    return () => window.removeEventListener("beforeunload", clearQR);
  }, []);
  useEffect(() => {
    if (didRun.current) return;
    didRun.current = true;

    if (qrFromRedux) {
      getCouponData(qrFromRedux);
    }
  }, [qrFromRedux, userType, stockFlag]);

  const handleScanning = async (result) => {
    if (lastScannedRef.current === result.text) return;
    lastScannedRef.current = result.text;

    getCouponData(result.text);

    setTimeout(() => {
      lastScannedRef.current = null;
    }, 2000);
  };
  const getCouponData = async (result) => {
    let qrParam = result;
    if (!qrFromRedux) {
      const url = new URL(result);
      qrParam = url.searchParams.get("qr");
    }

    try {
      const response = await getCuponCode({ couponCode: qrParam }).unwrap();
      if (response.success) {
        showToast("success", "Success", response.message);
        if (userType == 3) {
          setData(response);
          setInfName(response.infName);
          setUpiId(response.upi);
          setVerifiedFlag(response.verifiedFlag);
        }
        dispatch(clearQR());
      } else {
        showToast("warning", "Alert !", response.message);
        dispatch(clearQR());
      }
    } catch (error) {
      showToast("error", "Error", "Error submitting form. Please try again.");
      dispatch(clearQR());
    }
  };
  const couponCodeScan = async (result) => {
    try {
      const response = await scanCouponCode({
        couponCode: result,
        upi: upiId,
        infName: infName,
        distId: data.distId,
        distName: data.distName,
        distMobile: data.distMobile,
      }).unwrap();
      if (response.success == true) {
        dispatch(clearQR());
        onClose();
        navigate("/paymentProcess", {
          state: { amountValue: data.couponPoint, isSucess: PaymentApiSuccess },
        });
      } else {
        showToast("warning", "Alert !", response.message);
        dispatch(clearQR());
      }
    } catch (error) {
      showToast("error", "Error", "Error submitting form. Please try again.");
      dispatch(clearQR());
    }
  };
  const VerifyUpiId = async () => {
    setErrorMessage("");
    let regex = new RegExp(/^[a-zA-Z0-9.-]{2,256}@[a-zA-Z][a-zA-Z]{2,64}$/);
    if (upiId == null) {
      return "false";
    }
    if (regex.test(upiId) == true) {
      setErrorMessage("");
    } else {
      setErrorMessage("Invalid UPI ID. Try again with correct UPI ID");
      return "false";
    }
    try {
      const response = await upiVerification({
        upiId: upiId,
      }).unwrap();
      if (response.success == true) {
        setInfName(response.data.infName);
        setVerifiedFlag(response.data.verifiedFlag);
      } else {
        showToast("warning", "Alert !", response.message);
        dispatch(clearQR());
        setErrorMessage(response.message);
      }
    } catch (error) {
      showToast(
        "error",
        "Error",
        "Invalid UPI ID. For details kindly contact - 7303919854"
      );
      setErrorMessage(
        "An unexpected error occurred. Please contact our support team at 7303919854 for assistance."
      );
    }
  };

  const processPayement = () => {
    couponCodeScan(data.couponCode);
  };
  const handleClose = () => {
    dispatch(clearQR());
    onClose();
  };
  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl transform scale-100 animate-in slide-in-from-bottom-4 duration-300">
        <div className="p-4">
          <div className="flex justify-between items-center mb-4 ">
            <div className="flex items-center">
              <div className="w-8 h-8 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg">
                <ScanQrCodeIcon />
              </div>
              <h3 className="text-xl font-bold bg-gradient-to-r from-gray-800 to-gray-600 ml-2 bg-clip-text text-transparent">
                Scan QR
              </h3>
            </div>
            <button
              onClick={() => handleClose()}
              disabled={isPaymentLoading || isUpiVerificationLoading}
              className="text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-all duration-200 rounded-full group"
            >
              <X className="w-6 h-6 group-hover:scale-110 transition-transform duration-200" />
            </button>
          </div>
          {!data && detailLoading ? (
            <div className="fixed inset-0 z-[9999] bg-black/70 flex flex-col items-center justify-center space-y-6">
              <div className="flex space-x-3">
                <div className="w-4 h-4 bg-blue-400 rounded-full animate-bounce"></div>
                <div
                  className="w-4 h-4 bg-blue-500 rounded-full animate-bounce"
                  style={{ animationDelay: "0.2s" }}
                ></div>
                <div
                  className="w-4 h-4 bg-blue-600 rounded-full animate-bounce"
                  style={{ animationDelay: "0.4s" }}
                ></div>
                <div
                  className="w-4 h-4 bg-blue-700 rounded-full animate-bounce"
                  style={{ animationDelay: "0.6s" }}
                ></div>
              </div>
              <p className="text-white text-lg font-semibold tracking-wide">
                Processing...
              </p>
            </div>
          ) : !data && !qrFromRedux ? (
            <div>
              <div className="relative bg-black rounded-2xl h-full overflow-hidden">
                <BarcodeScannerComponent
                  className="w-full h-full"
                  facingMode={facingMode}
                  onUpdate={(err, result) => {
                    if (result) {
                      handleScanning(result);
                    }
                  }}
                />

                <div className="absolute inset-0 pointer-events-none">
                  <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-8 h-8 border-2 border-white/30 rounded-lg animate-ping"></div>
                </div>
              </div>
              <div className="mt-6 text-center">
                <div className="flex items-center justify-center space-x-2 mb-2">
                  <div className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse"></div>
                  <p className="text-black text-sm font-semibold">
                    Position QR code within the frame
                  </p>
                  <div className="w-2 h-2 bg-purple-400 rounded-full animate-pulse"></div>
                </div>
                <p className="text-gray-500 text-xs">
                  Keep steady for optimal scanning results
                </p>
              </div>
            </div>
          ) : (
            role === "Retailer" && (
              <>
                <div className="bg-gradient-to-br from-emerald-50 via-green-50 to-teal-50 border-2 border-emerald-200 p-4 rounded-3xl mb-6 shadow-xl relative overflow-hidden">
                  <div className="absolute inset-0 opacity-5">
                    <div className="absolute inset-0 bg-gradient-to-br from-green-400 to-emerald-600"></div>
                  </div>

                  <div className="relative flex items-start space-x-2">
                    <div className="flex-1">
                      <h4 className="font-bold text-green-800 text-l mb-4 flex items-center">
                        Scan Successful!
                      </h4>

                      <div className="space-y-4">
                        <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-2 border border-green-200/50 shadow-sm">
                          <div className="flex items-center space-x-2 mb-2">
                            <p className="text-sm text-green-700 font-semibold">
                              Coupon Details
                            </p>
                          </div>
                          <p className="text-gray-800 font-bold text-sm break-words bg-gradient-to-r from-gray-800 to-gray-600 bg-clip-text ml-4">
                            {data?.prodName || "N/A"}
                          </p>
                          <p className="text-gray-500 text-sm break-words bg-clip-text ml-4">
                            {"Coupon code - "} {data?.couponCode || "N/A"}
                          </p>
                        </div>

                        <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-2 border border-green-200/50 shadow-sm">
                          <div className="flex items-center space-x-2 mb-2">
                            <p className="text-sm text-green-700 font-semibold">
                              Cash Reward
                            </p>
                          </div>
                          <div className="flex items-center space-x-3">
                            <p className="text-xl font-black text-green-700 bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text ml-4">
                              ₹{data?.couponPoint || "0"}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-white to-gray-50 rounded-3xl border-2 border-gray-200 p-6 shadow-xl">
                  <label className="text-sm font-bold text-gray-700 mb-4 flex items-center">
                    <div className="w-8 h-8 bg-blue-600 rounded-xl flex items-center justify-center mr-3 shadow-lg">
                      <RectangleEllipsis className="text-white" />
                    </div>
                    UPI Details
                  </label>

                  <div className="relative">
                    {infName && verifiedFlag && (
                      <input
                        type="text"
                        value={infName}
                        disabled={verifiedFlag}
                        onChange={(e) => setInfName(e.target.value)}
                        placeholder=""
                        className={`w-full border-2 mb-4 text-gray-800 rounded-2xl px-5 py-4 pr-14 font-semibold text-lg focus:outline-none focus:ring-4 transition-all duration-300 shadow-inner ${
                          infName
                            ? "border-green-400 bg-green-50 focus:ring-green-200 focus:border-green-500 shadow-green-100"
                            : "border-gray-300 bg-gray-50 focus:ring-blue-200 focus:border-blue-400"
                        }`}
                      />
                    )}
                    <input
                      type="text"
                      value={upiId}
                      disabled={verifiedFlag}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="example@upi"
                      className={`w-full border-2 text-gray-800 rounded-2xl px-5 py-4 pr-14 font-semibold text-lg focus:outline-none focus:ring-4 transition-all duration-300 shadow-inner ${
                        upiId
                          ? `${
                              verifiedFlag > 0
                                ? "border-green-400 bg-green-50 focus:ring-green-200 focus:border-green-500 shadow-green-100"
                                : "border-yellow-400 bg-yellow-50 focus:ring-yellow-200 focus:border-yelow-500 shadow-yellow-100"
                            } `
                          : "border-gray-300 bg-gray-50 focus:ring-blue-200 focus:border-blue-400"
                      }`}
                    />

                    {isUpiVerificationLoading && (
                      <div className="flex items-center mt-4 text-sm text-blue-700 rounded-2xl p-4shadow-inner">
                        <Loader2 className="animate-spin mr-3 w-6 h-6 text-blue-600" />
                        <span className="font-semibold flex-1">
                          Fetching your UPI Information...
                        </span>
                        <div className="flex space-x-1">
                          <div className="w-2.5 h-2.5 bg-blue-500 rounded-full animate-bounce shadow-sm"></div>
                          <div
                            className="w-2.5 h-2.5 bg-blue-500 rounded-full animate-bounce shadow-sm"
                            style={{ animationDelay: "0.1s" }}
                          ></div>
                          <div
                            className="w-2.5 h-2.5 bg-blue-500 rounded-full animate-bounce shadow-sm"
                            style={{ animationDelay: "0.2s" }}
                          ></div>
                        </div>
                      </div>
                    )}
                    {errorMessage && (
                      <div className="flex items-center mt-4 text-sm text-red-700 rounded-2xl p-4shadow-inner">
                        <span className="font-semibold flex-1">
                          {errorMessage}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </>
            )
          )}

          <div className="space-y-4 mt-6">
            {upiId && (
              <div className="grid grid-cols-2 gap-4">
                <button
                  disabled={isPaymentLoading || isUpiVerificationLoading}
                  onClick={() => handleClose()}
                  className={`w-full bg-gradient-to-r ${isPaymentLoading || isUpiVerificationLoading ? "from-gray-300 to-gray-500":" from-gray-500 to-gray-600" } hover:from-gray-600 hover:to-gray-700 text-white py-4 px-6 rounded-2xl font-semibold text-lg shadow-lg `}
                >
                  Cancel
                </button>
                {verifiedFlag > 0 ? (
                  <button
                    onClick={() => processPayement()}
                    className={`w-full bg-gradient-to-r ${
                      isPaymentLoading
                        ? "from-gray-200 to-gray-400 "
                        : "from-green-600 to-emerald-600 "
                    }  text-white py-4 px-6 rounded-2xl font-semibold text-lg shadow-lg  flex items-center justify-center group`}
                  >
                    <span>{isPaymentLoading ? "Processing" : "Proceed"}</span>
                    {isPaymentLoading ? (
                      <svg
                        className="w-5 h-5 ml-2 animate-spin"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        />
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        />
                      </svg>
                    ) : (
                      <svg
                        className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform duration-200"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M13 7l5 5m0 0l-5 5m5-5H6"
                        />
                      </svg>
                    )}
                  </button>
                ) : (
                  <button
                    onClick={() => VerifyUpiId()}
                    className={`w-full bg-gradient-to-r ${
                      isUpiVerificationLoading
                        ? "from-gray-200 to-gray-400 "
                        : "from-yellow-600 to-amber-600 "
                    }  text-white py-4 px-6 rounded-2xl font-semibold text-lg shadow-lg  flex items-center justify-center group`}
                  >
                    <span>
                      {isUpiVerificationLoading ? "Verifying" : "Verify"}
                    </span>
                    {isUpiVerificationLoading ? (
                      <svg
                        className="w-5 h-5 ml-2 animate-spin"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        />
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        />
                      </svg>
                    ) : (
                      <svg
                        className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform duration-200"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M13 7l5 5m0 0l-5 5m5-5H6"
                        />
                      </svg>
                    )}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Scanner;
