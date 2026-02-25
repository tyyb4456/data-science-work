import React from 'react';

const ConfidenceGauge = ({ confidence, isPotable }) => {
  // Determine color based on confidence level
  const getColor = () => {
    if (confidence >= 80) return isPotable ? 'green' : 'red';
    if (confidence >= 65) return 'yellow';
    return 'orange';
  };

  const color = getColor();
  const colorClasses = {
    green: {
      bg: 'from-green-400 to-green-600',
      text: 'text-green-700',
      light: 'bg-green-100'
    },
    yellow: {
      bg: 'from-yellow-400 to-yellow-600',
      text: 'text-yellow-700',
      light: 'bg-yellow-100'
    },
    orange: {
      bg: 'from-orange-400 to-orange-600',
      text: 'text-orange-700',
      light: 'bg-orange-100'
    },
    red: {
      bg: 'from-red-400 to-red-600',
      text: 'text-red-700',
      light: 'bg-red-100'
    }
  };

  const currentColor = colorClasses[color];

  return (
    <div className="space-y-4">
      {/* Circular Progress */}
      <div className="flex items-center justify-center">
        <div className="relative w-40 h-40">
          {/* Background Circle */}
          <svg className="transform -rotate-90 w-40 h-40">
            <circle
              cx="80"
              cy="80"
              r="70"
              stroke="currentColor"
              strokeWidth="12"
              fill="transparent"
              className="text-gray-200"
            />
            {/* Progress Circle */}
            <circle
              cx="80"
              cy="80"
              r="70"
              stroke="url(#gradient)"
              strokeWidth="12"
              fill="transparent"
              strokeDasharray={`${2 * Math.PI * 70}`}
              strokeDashoffset={`${2 * Math.PI * 70 * (1 - confidence / 100)}`}
              className="transition-all duration-1000 ease-out"
              strokeLinecap="round"
            />
            {/* Gradient Definition */}
            <defs>
              <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" className={`${currentColor.bg.split(' ')[0].replace('from-', 'stop-')}`} />
                <stop offset="100%" className={`${currentColor.bg.split(' ')[1].replace('to-', 'stop-')}`} />
              </linearGradient>
            </defs>
          </svg>
          
          {/* Center Text */}
          <div className="absolute inset-0 flex items-center justify-center flex-col">
            <span className={`text-4xl font-bold ${currentColor.text}`}>
              {confidence.toFixed(1)}%
            </span>
            <span className="text-xs text-gray-500 mt-1">Confidence</span>
          </div>
        </div>
      </div>

      {/* Linear Progress Bar */}
      <div className="space-y-2">
        <div className="flex justify-between text-sm text-gray-600">
          <span>Low</span>
          <span>High</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-4 overflow-hidden">
          <div
            className={`h-full bg-gradient-to-r ${currentColor.bg} transition-all duration-1000 ease-out rounded-full`}
            style={{ width: `${confidence}%` }}
          />
        </div>
      </div>

      {/* Confidence Level Label */}
      <div className={`text-center py-3 rounded-lg ${currentColor.light}`}>
        <p className={`text-sm font-semibold ${currentColor.text}`}>
          {confidence >= 80 && 'Very High Confidence'}
          {confidence >= 65 && confidence < 80 && 'High Confidence'}
          {confidence >= 50 && confidence < 65 && 'Moderate Confidence'}
          {confidence < 50 && 'Low Confidence'}
        </p>
      </div>
    </div>
  );
};

export default ConfidenceGauge;