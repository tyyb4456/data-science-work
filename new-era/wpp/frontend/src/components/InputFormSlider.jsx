import React from 'react';
import { Send, RotateCcw, Info } from 'lucide-react';
import { WATER_PARAMETERS } from '../utils/constants';

const InputFormSlider = ({ formData, onChange, onSubmit, onReset, loading, disabled }) => {
  return (
    <form onSubmit={onSubmit} className="space-y-5">
      {/* Parameter Inputs with Sliders */}
      <div className="space-y-5">
        {WATER_PARAMETERS.map((param) => (
          <div key={param.name} className="space-y-2">
            {/* Label Row */}
            <div className="flex items-center justify-between">
              <label 
                htmlFor={param.name} 
                className="flex items-center text-sm font-medium text-gray-700"
              >
                <span className="text-xl mr-2">{param.icon}</span>
                <span>{param.label}</span>
              </label>
              
              {/* Value Display */}
              <div className="flex items-center space-x-2">
                <input
                  type="number"
                  value={formData[param.name]}
                  onChange={(e) => onChange(param.name, e.target.value)}
                  min={param.min}
                  max={param.max}
                  step={param.step}
                  disabled={disabled || loading}
                  className="w-24 px-2 py-1 border rounded text-sm text-right font-medium"
                />
                {param.unit && (
                  <span className="text-xs text-gray-500 w-12">{param.unit}</span>
                )}
              </div>
            </div>

            {/* Slider */}
            <div className="relative">
              <input
                type="range"
                id={param.name}
                name={param.name}
                value={formData[param.name]}
                onChange={(e) => onChange(param.name, e.target.value)}
                min={param.min}
                max={param.max}
                step={param.step}
                disabled={disabled || loading}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer slider"
              />
              
              {/* Range Labels */}
              <div className="flex justify-between text-xs text-gray-400 mt-1">
                <span>{param.min}</span>
                <span>{param.max}</span>
              </div>
            </div>

            {/* Description with Tooltip */}
            <div className="flex items-start space-x-1">
              <Info className="h-3 w-3 text-gray-400 mt-0.5 flex-shrink-0" />
              <p className="text-xs text-gray-500">{param.description}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Action Buttons */}
      <div className="flex gap-3 pt-4 border-t border-gray-200">
        <button
          type="submit"
          disabled={disabled || loading}
          className={`flex-1 flex items-center justify-center px-6 py-3 rounded-lg font-medium transition-all ${
            disabled || loading
              ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
              : 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white hover:from-blue-700 hover:to-cyan-700 hover:shadow-lg transform hover:-translate-y-0.5'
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

        <button
          type="button"
          onClick={onReset}
          disabled={disabled || loading}
          className={`px-6 py-3 rounded-lg font-medium transition-all ${
            disabled || loading
              ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
              : 'bg-gray-200 text-gray-700 hover:bg-gray-300 hover:shadow'
          }`}
          title="Reset to defaults"
        >
          <RotateCcw className="h-5 w-5" />
        </button>
      </div>
    </form>
  );
};

export default InputFormSlider;