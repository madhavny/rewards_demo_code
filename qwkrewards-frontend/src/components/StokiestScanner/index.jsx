import React, { useEffect, useState, useRef } from "react";
import { X, ScanQrCodeIcon, ArrowUp, QrCode } from "lucide-react";
import BarcodeScannerComponent from "react-qr-barcode-scanner";
import { showToast } from "../Toast/showToast";
import { useGetStockCuponDataMutation } from "../../store/services/getStockCouponDetail";
import { useDispatch, useSelector } from "react-redux";
import { clearQR, setQR } from "../../store/feature/qrSlice";
import DistributorDropdown from "../DistributorDropDown";
import DistributorSelectionModel from "../DistributorSelectionModel";
import { useStockOutCouponMutation } from "../../store/services/stockOutCoupon";
import { useFactoryStockOutMutation } from "../../store/services/factoryStockOut";

const StockiestScanner = ({ onScan,onClose, userType }) => {
  const lastScannedRef = useRef(null);
  const dispatch = useDispatch();
  const [upiId, setUpiId] = useState("");
  const [showScanner, setShowScanner] = useState(false);
  const [dropDownOpen, setDropDownOpen] = useState(false);
  const [multipleCouponCode, setMultipleCouponCode] = useState([]);
  const [stockInFlag, setStockInFlag] = useState(0);
  const [distributorData, setDistributorData] = useState();
  const [showSelection, setShowSelection] = useState(false);
  const [data, setData] = useState(null);
  const [facingMode] = useState("environment");
  const [getStockCouponDetail, { isLoading }] = useGetStockCuponDataMutation();
  const [stockOutCoupon, { isLoading: stockOutLoading }] =
    useStockOutCouponMutation();
  const [factoryStockOut, { isLoading: factoryStockLoading }] =
    useFactoryStockOutMutation();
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
      setShowSelection(true);
      setStockInFlag(1);
      getCheckStockCoupon(qrFromRedux, 1);
    }
  }, [qrFromRedux, userType, stockFlag]);

  const getCheckStockCoupon = async (result, flag) => {
    let qrParam = result;

    if (!qrFromRedux) {
      const url = new URL(result);
      qrParam = url.searchParams.get("qr");
    } else {
      qrParam = qrFromRedux;
    }

    try {
      const response = await getStockCouponDetail({
        couponCode: qrParam,
        stockType: flag ?? stockInFlag,
      }).unwrap();

      if (response.success === true) {
        if (flag == 1 || stockInFlag == 1) {
          const exists = multipleCouponCode.some((item) => item.id === qrParam);

          if (!exists) {
            setMultipleCouponCode((prev) => [
              ...prev,
              { name: qrParam, id: qrParam },
            ]);
            showToast("success", "Success", "Added to list");
          } else {
            showToast("warning", "Alert!", "Code already added");
          }
        } else {
          showToast("success", "Success", response.message);
        }
      } else {
        showToast("warning", "Alert!", response.message);
      }
    } catch (error) {
      showToast("error", "Error", "Error submitting stock. Please try again.");
    }
  };

  const handleScanning = async (result) => {
    if (lastScannedRef.current === result.text) return;

    lastScannedRef.current = result.text;
    await getCheckStockCoupon(result.text);

    setTimeout(() => {
      lastScannedRef.current = null;
    }, 1000);
  };
  const getCouponData = async () => {
    try {
      const response = await stockOutCoupon({
        distributorId: distributorData.id,
        coupons: multipleCouponCode,
      }).unwrap();
      if (response.success) {
        showToast("success", "Success", response.message);
        handleClose();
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
  const submitSuperStockiest = async () => {
    try {
      const response = await factoryStockOut({
        superStockistId: distributorData.id,
        coupons: multipleCouponCode,
      }).unwrap();
      if (response.success) {
        showToast("success", "Success", response.message);
        handleClose();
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
  const handleProceedButton = () => {
    if (userType == 5) {
      getCouponData();
    } else {
      submitSuperStockiest();
    }
  };
  const handleClose = () => {
    onClose();
    dispatch(clearQR());
    setDistributorData({});
    setShowScanner(false);
    setMultipleCouponCode([]);
  };
  const handleCloseDistributor = () => {
    dispatch(clearQR());
    setShowSelection(false);
  };
  const handleStockiestButton = (value) => {
    onScan()
    setStockInFlag(value);
    if (value == 0) {
      setShowScanner(true);
    } else {
      setShowSelection(true);
    }
  };
  return (
    <>
      <div className="border-1 border-gray-200 p-2 mt-4 mb-8 rounded-2xl">
        <div className="mb-8  ">
          <h2 className="text-xl font-semibold text-gray-600">
            Inventory Scanner
          </h2>
          <p className="text-gray-400 text-xs">
            Scan QR codes to manage your stock efficiently
          </p>
        </div>
        <div className="space-y-4">
          <div className="relative group">
            <button
              onClick={() => handleStockiestButton(1)}
              className="w-full bg-gradient-to-br from-rose-500 via-rose-600 to-rose-700  text-white py-4 px-4 rounded-xl shadow-lg  flex items-center justify-between group relative overflow-hidden"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/10 to-white/0 transform -skew-x-12 translate-x-full group-hover:translate-x-[-200%] transition-transform duration-1000"></div>

              <div className="flex items-center space-x-4 relative z-10">
                <div className="bg-white/20 p-2 rounded-xl">
                  <ArrowUp className="w-6 h-6" />
                </div>
                <div className="text-left">
                  <div className="text-lg font-bold">Stock Out</div>
                  <div className="text-rose-100 text-xs">Remove inventory</div>
                </div>
              </div>

              <div className="bg-white/20 p-2 rounded-lg relative z-10">
                <QrCode className="w-6 h-6" />
              </div>
            </button>
          </div>
        </div>
      </div>
      {showSelection && (
        <DistributorSelectionModel
          setDistributorData={setDistributorData}
          onClose={() => handleCloseDistributor()}
          onSelection={() => setShowScanner(true)}
          role={userType}
        />
      )}
      {showScanner && (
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
                  className="text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-all duration-200 rounded-full group"
                >
                  <X className="w-6 h-6 group-hover:scale-110 transition-transform duration-200" />
                </button>
              </div>
              {stockInFlag == 1 && (
                <div className="mb-4">
                  <DistributorDropdown
                    multipleCoupon={multipleCouponCode}
                    isMultipleCoupon= {true}
                    isSearch={false}
                    value={distributorData}
                    placeholder="Scan QR"
                    className="w-full"
                    isOpened={dropDownOpen}
                    disabled={!multipleCouponCode.length}
                    count={multipleCouponCode.length}
                  />
                </div>
              )}
              {isLoading && (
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
              )}

              <div>
                <div className="relative bg-black rounded-sm h-full overflow-hidden">
                  <BarcodeScannerComponent
                    className="w-full h-full"
                    facingMode={facingMode}
                    onUpdate={(err, result) => {
                      if (result) {
                        handleScanning(result);
                      }
                    }}
                  />
                </div>
                {multipleCouponCode.length <= 0 ? (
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
                ) : (
                  <button
                    disabled={stockOutLoading || factoryStockLoading}
                    onClick={() => handleProceedButton()}
                    className={`w-full mt-4 bg-gradient-to-r  ${(stockOutLoading || factoryStockLoading)  ? "from-gray-200 to-gray-400 ":"from-gray-600 to-black"}   text-white p-4 rounded-sm font-semibold text-lg shadow-lg flex items-center justify-center group `}
                  >
                    <span>{(stockOutLoading || factoryStockLoading)? "Processing..." : "Proceed"}</span>
                    {(stockOutLoading || factoryStockLoading) ? (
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
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default StockiestScanner;
