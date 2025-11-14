import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { LockIcon, Info, Calendar, Gift } from "lucide-react";
import { useGetRwardDetailQuery } from "../../store/services/getRewardBanner";
import { showToast } from "../Toast/showToast";

const StreakBanner = () => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [rewardsData, setRewardsData] = useState([]);
  const [error, setError] = useState(false);
  const { data, isLoading, isSuccess, refetch } = useGetRwardDetailQuery();

  useEffect(() => {
    getRewardBannerData();
  }, [data, isLoading, isSuccess]);
  const getRewardBannerData = () => {
    try {
      if (!data) return;
      if (data.success == true) {
        setRewardsData(data.result);
      } else {
        showToast("error", "Error", data.message);
        setError(true);
      }
    } catch (err) {
      showToast("error", "Error", "Something went wrongggg, contact to support");
      setError(true);
    }
  };
  const subTitle = "Scan to win exciting cash rewards";

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % rewardsData.length);
    }, 9000);
    return () => clearInterval(interval);
  }, [rewardsData.length]);

  const handleDotClick = (index) => {
    setCurrentSlide(index);
  };
  const achievementLength = rewardsData[currentSlide]?.offers.length;
  return !isSuccess ? (
    <div className="rounded-2xl items-center justify-center flex flex-col mb-6 text-center bg-gradient-to-r from-blue-50 to-indigo-50 p-6 border border-blue-200">
      <h3 className="text-blue-800 font-bold text-lg font-stretch-110% mb-2">
        Banner Update Soon
      </h3>
      <p className="text-gray-500 text-sm">
        Our banners are being updated. Thank you for your patience!
      </p>
    </div>
  ) : (
    <div
      className={`relative ${
        rewardsData[currentSlide]?.id != 3
          ? achievementLength == 4
            ? "h-40"
            : `h-50`
          : "h-40"
      }  overflow-hidden mt-2`}
    >
      <AnimatePresence mode="wait">
        {rewardsData[currentSlide] ? (
          <motion.div
            key={rewardsData[currentSlide]?.id}
            initial={{ opacity: 0, x: 100 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -100 }}
            transition={{ duration: 0.6 }}
            className={`absolute inset-0 rounded-2xl mx-4 text-white bg-gradient-to-r ${
              rewardsData[currentSlide]?.id === 1
                ? "from-blue-700 to-black"
                : rewardsData[currentSlide]?.id === 2
                ? "from-orange-800 to-black"
                : "from-blue-50 to-indigo-50"
            } p-4`}
          >
            {rewardsData[currentSlide]?.id != 3 && (
              <>
                <div className="text-s font-bold drop-shadow-sm">
                  {rewardsData[currentSlide]?.prod_name}
                </div>
                <div className="text-xs text-gray-400 font-medium mb-4 drop-shadow-sm">
                  {subTitle}
                </div>
              </>
            )}
            {rewardsData[currentSlide]?.id != 3 && (
              <div className="grid grid-cols-4 gap-2  ">
                {rewardsData[currentSlide]?.offers.map((item, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: index * 0.1 }}
                    className="flex flex-col items-center "
                  >
                    {/* Icon */}
                    <div className="text-xl mb-1 text-green-500 drop-shadow-lg">
                      {item.cash_reward != "Unlock" ? (
                        item.cash_reward
                      ) : (
                        <LockIcon
                          width={28}
                          height={28}
                          className="text-gray-500"
                        />
                      )}
                    </div>
                    {/* Days */}
                    <div className="text-xs font-bold  drop-shadow-sm">
                      {item.qr_scan_target}
                      {" Scans"}
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
            {rewardsData[currentSlide]?.id == 3 && (
              <div className="relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-blue-100/30 rounded-full -translate-y-16 translate-x-16"></div>
                <div className="absolute bottom-0 left-0 w-24 h-24 bg-indigo-100/20 rounded-full translate-y-12 -translate-x-12"></div>
                <div className="relative flex items-start gap-3">
                  <div className="flex-shrink-0 w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                    <Info className="w-5 h-5 text-blue-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <Gift className="w-4 h-4 text-blue-600" />
                      <h3 className="text-sm font-semibold text-gray-800">
                        {rewardsData[currentSlide].prod_name}
                      </h3>
                    </div>
                    <p className="text-sm text-gray-700 leading-relaxed">
                      {rewardsData[currentSlide].sub_title}
                    </p>
                    <div className="flex items-center gap-1 mt-2 text-xs text-blue-600">
                      <Calendar className="w-3 h-3" />
                      <span className="font-medium">
                        {rewardsData[currentSlide].date_value}
                      </span>
                    </div>
                  </div>
                  <div className="flex-shrink-0">
                    <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></div>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        ) : (
          <p>Loading...</p>
        )}
      </AnimatePresence>

      {/* Dots Indicator */}
      <div className="absolute bottom-2 left-0 right-0 flex justify-center space-x-2">
        {rewardsData.map((_, i) => (
          <button
            key={i}
            onClick={() => handleDotClick(i)}
            className={`w-2 h-2 rounded-full transition-all duration-200 ${
              i === currentSlide
                ? "bg-white scale-110"
                : "bg-white/50 hover:bg-white/75"
            }`}
          />
        ))}
      </div>
    </div>
  );
};

export default StreakBanner;
