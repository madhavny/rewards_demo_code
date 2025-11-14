import { useState ,useEffect} from "react";
import {
  useSendOTPMutation,
  useVerifyOTPMutation,
} from "../store/services/auth/authApi";
import { useNavigate } from "react-router-dom";
import { showToast } from "../components/Toast/showToast";
import myLogo from "../assets/basiq-q-logo.svg";
import { useDispatch, useSelector } from "react-redux";
import { stockInFlag } from "../store/feature/stockFlagSlice";
import { RefreshCcwIcon, ShieldCheck } from "lucide-react";
import upiLogo from "../assets/upiLogo.png"
const LoginPage = ({ onLogin }) => {
  const qrCode = useSelector((state) => state.qr.scannedQR);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [mobile, setMobile] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState("mobile"); // mobile, otp
  const [loading, setLoading] = useState(false);

  const [sendOTP, { isLoading: otpLoading }] = useSendOTPMutation();
  const [verifyOtp, { isLoading }] = useVerifyOTPMutation();
  const [timer, setTimer] = useState(15);

  useEffect(() => {
    let interval;
    if (step === "otp" && timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [step, timer]);

  const handleResendOTP = async () => {
    setTimer(15);
    await handleSendOTP();
  };

  const handleSendOTP = async () => {
    if (mobile.length !== 10) return;
    setLoading(true);

    try {
      const response = await sendOTP({ phone: mobile }).unwrap();
      if (response.success == true) {
        setStep("otp");
        showToast("success", response.message, "on +91 " + mobile);
        setLoading(otpLoading);
      } else {
        setLoading(otpLoading);
        showToast("error", "Something went wrong", response.message);
      }
    } catch (err) {
      showToast(
        "error",
        "Error",
        "Something went wrong, connect with support."
      );
      setLoading(otpLoading);
    }
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault();

    setLoading(true);
    try {
      const response = await verifyOtp({
        phone: mobile,
        otp: otp,
        couponCode: qrCode ?? "",
      }).unwrap();
      if (response.success == true) {
        if (response.token) {
          sessionStorage.setItem("userToken", JSON.stringify(response.token));
          dispatch(stockInFlag(response.stockInFlag));
          onLogin(response.token);
          setTimeout(() => {
            navigate("/dashboard", { replace: true });
          }, 0);
        } else {
         showToast("warning","Alert!","Unauthorised scanning,contact to support")

        }
        setLoading(isLoading);
      } else {
        setLoading(isLoading);
        showToast("error", "Something went wrong", response.message);
      }
    } catch (err) {
      setLoading(isLoading);
      showToast("error", "Error", "Something went wrong, connect with support");
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-end bg-[url('/loginBg.png')] bg-cover bg-center">
      {" "}
      <div className="bg-white rounded-tl-4xl rounded-tr-4xl max-w-180 w-full  p-4">
        <div className="text-center mb-4 border-b-1 border-gray-200  ">
          <div className="w-18 h-18 mx-auto flex items-center justify-center">
            <img src={myLogo} alt="Logo" className="w-28 h-28" />
          </div>
        </div>
        {step === "mobile" ? (
          <div className="space-y-6">
            <div>
              <h1 className="text-lg font-bold text-gray-800 font-mono ">
                Welcome Back!
              </h1>
              <h1 className="text-xs  text-gray-400">
                Login with mobile number
              </h1>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-500 mb-2">
                Mobile Number
              </label>
              <input
                type="tel"
                value={mobile}
                onFocus={(e) =>
                  e.target.scrollIntoView({
                    behavior: "smooth",
                    block: "center",
                  })
                }
                onChange={(e) =>
                  setMobile(e.target.value.replace(/\D/g, "").slice(0, 10))
                }
                placeholder="XXX XXXX XXX"
                className="w-full px-4 py-3 border text-black border-gray-300 rounded-lg focus:ring-2 font-sans focus:ring-blue-500 focus:border-transparent"
                required
              />
            </div>

            <button
              onClick={handleSendOTP}
              disabled={mobile.length !== 10 || loading}
              className="w-full bg-blue-500 hover:bg-blue-600 disabled:bg-gray-400 text-white py-3 px-4 rounded-lg transition-colors"
            >
              {loading ? "Sending OTP..." : "Send OTP"}
            </button>
            <div className="mt-4">
              <p className="text-xs text-gray-600 text-center">
                By continuing, you agree to our{" "}
                <a href="#terms" className="text-blue-600 hover:underline">
                  Terms
                </a>{" "}
                and{" "}
                <a href="#privacy" className="text-blue-600 hover:underline">
                  Privacy Policy
                </a>
              </p>
            </div>

            <div className="mt-6 mx-auto flex items-center justify-center">
              <ShieldCheck className=" fill-green-600 stroke-white" />
              <p className="text-gray-400 text-sm pr-2 ">Secured by </p>
              <img
                src={upiLogo}
                alt="Logo"
                className="w-20 h-6 pl-2 border-l-1 border-gray-300 "
              />
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="w-[60%]">
              <h1 className="text-lg font-bold text-gray-800 font-mono mb-2">
                Enter OTP!
              </h1>
              <h1 className="text-xs  text-gray-400">
                We have sent one-time verification code to +91 {mobile}
              </h1>
            </div>

            <div>
         
              <input
                type="tel"
                value={otp}
                onFocus={(e) =>
                  e.target.scrollIntoView({
                    behavior: "smooth",
                    block: "center",
                  })
                }
                onChange={(e) =>
                  setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                placeholder="Enter 6-digit OTP "
                className="w-full px-4 py-3 border text-black border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-center text-xl"
                required
              />
            </div>
            <div className="text-center flex items-center justify-center space-x-3">
              <button
                type="button"
                onClick={() => {setStep("mobile"),setTimer(15)}}
                className="text-blue-500 text-sm font-medium hover:underline border-r pr-3 border-gray-300"
              >
                Change number
              </button>

              {timer > 0 ? (
                <span className="text-gray-400 text-sm">
                  Resend in <span className="font-semibold">{timer}s</span>
                </span>
              ) : (
                <a
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    handleResendOTP();
                  }}
                  className="text-green-600 text-sm flex font-medium items-center "
                >
                  <RefreshCcwIcon className="h-6 w-6 pr-2" />Resend OTP
                </a>
              )}
            </div>
            <button
              onClick={handleVerifyOTP}
              disabled={otp.length !== 6 || loading}
              className="w-full bg-blue-500 hover:bg-blue-600 disabled:bg-gray-400 text-white py-3 px-4 rounded-lg transition-colors"
            >
              {loading ? "Verifying..." : "Verify OTP"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default LoginPage;
