import React, { useState, useEffect } from "react";
import Confetti from "react-confetti";
import { useWindowSize } from "react-use";

const CongratulationsScreen = ({ amount }) => {
  const [isVisible, setIsVisible] = useState(false);
  const { width, height } = useWindowSize();
  useEffect(() => {
    // Animation delay for entrance effect
    const timer = setTimeout(() => setIsVisible(true), 100);
    return () => clearTimeout(timer);
  }, []);

  return (
    <>
      <Confetti
        width={width}
        height={height}
        gravity={0.4}
        wind={0.01}
        recycle={false}
      />
      <div className="min-h-screen text-white flex flex-col items-center justify-center px-4 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b "></div>

        <div className="absolute inset-0">
          {[...Array(20)].map((_, i) => (
            <div
              key={i}
              className="absolute w-1 h-1 bg-yellow-400 rounded-full opacity-30 animate-pulse"
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
                animationDelay: `${Math.random() * 2}s`,
                animationDuration: `${2 + Math.random() * 3}s`,
              }}
            ></div>
          ))}
        </div>

        <div
          className={`relative z-10 text-center transition-all duration-1000 transform ${
            isVisible ? "translate-y-0 opacity-100" : "translate-y-10 opacity-0"
          }`}
        >
          <div className="mb-8">
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold bg-gradient-to-r from-yellow-400 via-yellow-300 to-yellow-500 bg-clip-text text-transparent mb-4 tracking-wide">
              Congratulations
            </h1>
            <p className="text-xl md:text-2xl text-gray-300 font-light">
              you won
            </p>
          </div>

          <div className="flex flex-col items-center space-y-6">
            <div className="text-center">
              <div className="text-5xl md:text-6xl font-bold text-white mb-2 animate-pulse">
                ₹{amount}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default CongratulationsScreen;
