import React, { useState } from 'react';
import { Check, Flame } from 'lucide-react';

const StreakChallenge = () => {
  // Mock data - replace with your actual data
  const [streakData] = useState({
    currentStreak: 3,
    userName: "Ishaan",
    completedDays: [true, true, true, false, false, false, false], // M, T, W, T, F, S, S
    weekDays: ['M', 'T', 'W', 'T', 'F', 'S', 'S']
  });

  const getDayStatus = (index) => {
    if (streakData.completedDays[index]) {
      return 'completed';
    } else if (index === streakData.completedDays.findIndex((day, i) => !day && i <= 3)) {
      return 'current'; // Today (first incomplete day within reasonable range)
    }
    return 'pending';
  };

  return (

      <div className="bg-white rounded-2xl border-2 border-blue-500 overflow-hidden shadow-lg mb-4">
        {/* Header */}
        <div className="p-4">
          <div className="flex items-start justify-between mb-3">
            <div className="flex-1">
              <h2 className="text-l font-bold text-gray-900 mb-2">
                Streak Challenge
              </h2>
              <p className="text-gray-600 text-s ">
                You're doing really great
              </p>
            </div>
            
            {/* Streak Counter */}
            <div className="flex items-center gap-3 bg-gray-50 rounded-2xl px-4 py-2">
              <div className="relative">
                <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                  <Flame className="w-6 h-6 text-white" />
                </div>
              </div>
                <p className='text-black text-l font-bold '>{streakData.currentStreak}</p>  

            </div>
          </div>
        </div>

        {/* Week Progress */}
        <div className="px-6 pb-4">
          <div className="flex justify-between items-center gap-2">
            {streakData.weekDays.map((day, index) => {
              const status = getDayStatus(index);
              
              return (
                <div key={index} className="flex flex-col items-center gap-2">
                  {/* Circle */}
                  <div className={`
                    w-8 h-8 rounded-full flex items-center justify-center border-2 transition-all duration-300
                    ${status === 'completed' 
                      ? 'bg-blue-500 border-blue-500 shadow-lg' 
                      : status === 'current'
                      ? 'bg-blue-100 border-blue-300 ring-2 ring-blue-500 ring-opacity-30'
                      : 'bg-gray-100 border-gray-300'
                    }
                  `}>
                    {status === 'completed' ? (
                      <Check className="w-4 h-4 text-white" />
                    ) : status === 'current' ? (
                      <div className="w-3 h-3 bg-blue-500 rounded-full animate-pulse" />
                    ) : (
                      <div className="w-3 h-3 bg-gray-400 rounded-full" />
                    )}
                  </div>
                  
                  {/* Day Label */}
                  <span className={`
                    text-sm font-medium
                    ${status === 'completed' 
                      ? 'text-blue-600' 
                      : status === 'current'
                      ? 'text-blue-500'
                      : 'text-gray-400'
                    }
                  `}>
                    {day}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Progress Bar */}
          {/* <div className="mt-6">
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-gradient-to-r from-blue-500 to-purple-600 h-2 rounded-full transition-all duration-500"
                style={{ 
                  width: `${(streakData.currentStreak / 7) * 100}%` 
                }}
              ></div>
            </div>
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>Week Progress</span>
              <span>{streakData.currentStreak}/7 days</span>
            </div>
          </div> */}

          {/* Motivational Message */}
          {/* <div className="mt-4 text-center">
            <p className="text-sm text-gray-600">
              {streakData.currentStreak >= 5 
                ? "Amazing! You're almost at a full week! 🎉"
                : streakData.currentStreak >= 3
                ? "Great momentum! Keep it going! 💪"
                : "You've got this! Every day counts! 🌟"
              }
            </p>
          </div> */}
        </div>
      </div>

  );
};

export default StreakChallenge;