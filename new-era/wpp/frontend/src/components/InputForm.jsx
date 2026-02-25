import React from 'react';
import { Send, RotateCcw, Info } from 'lucide-react';
import { WATER_PARAMETERS } from '../utils/constants';

const InputForm = ({ formData, onChange, onSubmit, onReset, loading, disabled }) => {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {/* Parameter Inputs */}
      <div className="space-y-4">
        {WATER_PARAMETERS.map((param) => (
          <div key={param.name} className="space-y-2">
            {/* Label with Icon and Info */}
            <div className="flex items-center justify-between">
              <label 
                htmlFor={param.name} 
                className="flex items-center text-sm font-medium text-gray-700"
              >
                <span className="text-xl mr-2">{param.icon}</span>
                <span>{param.label}</span>
                {param.unit && (
                  <span className="ml-1 text-gray-500 font-normal">({param.unit})</span>
                )}
              </label>
              
              {/* Info Tooltip */}
              <div className="group relative">
                <Info className="h-4 w-4 text-gray-400 cursor-help" />
                <div className="absolute right-0 bottom-full mb-2 hidden group-hover:block w-64 p-2 bg-gray-900 text-white text-xs rounded-lg shadow-lg z-10">
                  {param.description}
                  <div className="absolute top-full right-4 -mt-1 border-4 border-transparent border-t-gray-900"></div>
                </div>
              </div>
            </div>

            {/* Input with Range Display */}
            <div className="space-y-1">
              <input
                type="number"
                id={param.name}
                name={param.name}
                value={formData[param.name]}
                onChange={(e) => onChange(param.name, e.target.value)}
                min={param.min}
                max={param.max}
                step={param.step}
                disabled={disabled || loading}
                className={`w-full px-4 py-2.5 border rounded-lg text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all ${
                  disabled || loading
                    ? 'bg-gray-100 cursor-not-allowed'
                    : 'bg-white hover:border-blue-300'
                }`}
                required
              />
              
              {/* Range Indicator */}
              <div className="flex justify-between text-xs text-gray-500">
                <span>Min: {param.min}</span>
                <span>Max: {param.max}</span>
              </div>

              {/* Visual Range Bar */}
              <div className="relative w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="absolute h-full bg-gradient-to-r from-blue-400 to-blue-600 rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.min(
                      ((formData[param.name] - param.min) / (param.max - param.min)) * 100,
                      100
                    )}%`,
                  }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Action Buttons */}
      <div className="flex gap-3 pt-4 border-t border-gray-200">
        {/* Submit Button */}
        <button
          type="submit"
          disabled={disabled || loading}
          className={`flex-1 flex items-center justify-center px-6 py-3 rounded-lg font-medium transition-all ${
            disabled || loading
              ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
              : 'bg-blue-600 text-white hover:bg-blue-700 hover:shadow-lg transform hover:-translate-y-0.5'
          }`}
        >
          {loading ? (
            <>
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
              Analyzing...
            </>
          ) : (
            <>
              <Send className="h-5 w-5 mr-2" />
              Check Water Quality
            </>
          )}
        </button>

        {/* Reset Button */}
        <button
          type="button"
          onClick={onReset}
          disabled={disabled || loading}
          className={`px-6 py-3 rounded-lg font-medium transition-all ${
            disabled || loading
              ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
              : 'bg-gray-200 text-gray-700 hover:bg-gray-300 hover:shadow'
          }`}
        >
          <RotateCcw className="h-5 w-5" />
        </button>
      </div>

      {/* Helper Text */}
      <p className="text-xs text-gray-500 text-center pt-2">
        All fields are required. Hover over <Info className="inline h-3 w-3" /> for parameter explanations.
      </p>
    </form>
  );
};

export default InputForm;