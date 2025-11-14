import { QrCode, PowerCircle, ChevronRight, History } from "lucide-react";
import { useState, useEffect, lazy, Suspense } from "react";
import Scanner from "../components/Scanner/Scanner";
import { useGetUserDetailQuery } from "../store/services/getUserDetail";
import { showToast } from "../components/Toast/showToast";
import { useSelector, useDispatch } from "react-redux";
import StockiestScanner from "../components/StokiestScanner";
import { useNavigate } from "react-router-dom";
const StreakBanner = lazy(() => import("../components/StreakBanner"));
const RetailerProfile = lazy(() => import("../components/RetailerProfile"));
const DashboardPage = ({ onLogout }) => {
  const navigate = useNavigate();
  const stockInFlag = useSelector((state) => state.stock.stockFlag);
  const qrCode = useSelector((state) => state.qr.scannedQR);
  const dispatch = useDispatch();
  const [showScanner, setShowScanner] = useState(false);
  const [showSelection, setShowSelection] = useState(false);
  const [showHistory, setShowHistory] = useState(true);
  const [userData, setUserData] = useState([]);
  const [history, setHistory] = useState([]);
  const userToken = JSON.parse(sessionStorage.getItem("userToken") || "null");

  const { data, isLoading, isSuccess, refetch } = useGetUserDetailQuery(
    undefined,
    {
      skip: !userToken,
      refetchOnMountOrArgChange: true,
    }
  );
  useEffect(() => {
    const clearQR = () => {
      dispatch(clearQR());
    };

    window.addEventListener("beforeunload", clearQR);
    return () => window.removeEventListener("beforeunload", clearQR);
  }, []);
  useEffect(() => {
    getUserData();
    const savedHistory =
      JSON.parse(sessionStorage.getItem("distributorHistory")) || [];
    setHistory(savedHistory);
  }, [data, isLoading, isSuccess]);
  useEffect(() => {
    if (!showScanner) {
      refetch();
      getUserData();
    }
  }, [showScanner, showHistory]);

  const getUserData = async () => {
    try {
      if (data?.success) {
        setUserData(data.result);
        sessionStorage.setItem("mobileNo", data.result.mobileNo);
        sessionStorage.setItem("role", data.result.influencerType);
        if (qrCode) {
          setShowScanner(true);
          setShowHistory(false);
        }
      }
    } catch (err) {
      showToast("error", "Error", "Something went, contact to support");
    }
  };

  const handleScan = () => {
    setShowHistory(true);
  };
  const handleCloseScanner = () => {
    setShowScanner(false);
    setShowHistory(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <main className="flex-1 max-w-4xl mx-auto px-2 py-2 w-full flex flex-col mt-4 ">
        <button
          onClick={onLogout}
          className=" border-1 border-red-200 p-2 bg-red-50 ml-auto rounded-full mb-4 transition-colors flex items-center justify-between "
        >
          <PowerCircle className="w-5 h-5 text-red-600" />{" "}
          <p className="text-red-600 pl-2">Logout</p>
        </button>
        <RetailerProfile userDetail={userData} />
        {userData.type == 3 && (
          <>
            <StreakBanner />

            <div className="bg-white rounded-lg shadow-sm p-2 mt-6 mb-6">
              <div>
                <h2 className="text-lg font-semibold mb-4 text-gray-600">
                  Scan QR
                </h2>
                <button
                  onClick={() => {
                    setShowScanner(true), setShowHistory(false);
                  }}
                  className="w-full bg-gradient-to-br from-emerald-500 via-emerald-600 to-emerald-700  text-white py-2 px-2 rounded-xl shadow-lg flex items-center justify-between group relative overflow-hidden"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/10 to-white/0 transform -skew-x-12 translate-x-full group-hover:translate-x-[-200%] transition-transform duration-1000"></div>

                  <div className="flex items-center space-x-4 relative z-10">
                    <div className="text-left px-2 py-1">
                      <div className="text-xl font-semibold">
                        {" "}
                        {userData.influencerType === "Retailer"
                          ? "Scan Product QR"
                          : "Scan Box QR"}
                      </div>
                      <div className="text-gray-200 text-xs">
                        {userData.influencerType === "Retailer"
                          ? "Scan qr & redeem reward"
                          : ""}
                      </div>
                    </div>
                  </div>

                  <div className="bg-white/20 p-2 rounded-lg relative z-10">
                    <QrCode className="w-6 h-6" />
                  </div>
                </button>
              </div>
            </div>
          </>
        )}
        {(userData.type == 5 || userData.type == 7) && (
          <StockiestScanner
            onScan={handleScan}
            onClose={() => handleCloseScanner()}
            qrCodeValue={qrCode}
            userType={userData.type}
          />
        )}
        <button
          onClick={() =>
            navigate("/historyList", {
              state: {
                role: userData.type,
              },
            })
          }
          className="w-full bg-gradient-to-br from-blue-700 via-blue-800 to-blue-700  text-white py-4 px-4 rounded-lg shadow-lg  flex items-center justify-between group relative overflow-hidden"
        >
          <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/10 to-white/0 transform -skew-x-12 translate-x-full group-hover:translate-x-[-200%] transition-transform duration-1000"></div>
          <div className="flex items-center space-x-4 relative z-10">
            <div className="text-left flex items-center gap-4 ">
              <History />
              <div className="text-lg font-bold">
                {userData.type == 3
                  ? "View Cash Reward History"
                  : "View Stock History"}
              </div>
            </div>
          </div>

          <div className="bg-white/20 p-2 rounded-full">
            <ChevronRight className="w-6 h-6" />
          </div>
        </button>
      </main>

      {showScanner && userData.type == 3 && (
        <Scanner
          onScan={handleScan}
          onClose={() => handleCloseScanner()}
          qrCodeValue={qrCode}
          userType={userData.type}
        />
      )}
      {isLoading && (
        <div className="fixed inset-0 z-[9999] bg-white flex flex-col items-center justify-center space-y-6">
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
          <p className="text-black text-lg font-semibold tracking-wide">
            Processing...
          </p>
        </div>
      )}
    </div>
  );
};

export default DashboardPage;
