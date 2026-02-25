import React from 'react';
import { CheckCircle, XCircle, AlertTriangle, TrendingUp, TrendingDown } from 'lucide-react';
import ConfidenceGauge from './ConfidenceGauge';

const ResultDisplay = ({ prediction }) => {
  const isPotable = prediction.prediction === 1;
  const riskColors = {
    LOW: 'green',
    MEDIUM: 'yellow',
    HIGH: 'red'
  };
  
  const riskColor = riskColors[prediction.risk_level];

  return (
    <div className="space-y-6">
      {/* Main Prediction Card */}
      <div className={`relative overflow-hidden rounded-2xl p-8 ${
        isPotable 
          ? 'bg-gradient-to-br from-green-50 to-emerald-50 border-2 border-green-200' 
          : 'bg-gradient-to-br from-red-50 to-rose-50 border-2 border-red-200'
      }`}>
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-5">
          <div className="absolute inset-0" style={{
            backgroundImage: `radial-gradient(circle at 2px 2px, currentColor 1px, transparent 0)`,
            backgroundSize: '32px 32px'
          }}></div>
        </div>

        {/* Content */}
        <div className="relative">
          <div className="flex items-center justify-center mb-4">
            {isPotable ? (
              <CheckCircle className="h-20 w-20 text-green-500" />
            ) : (
              <XCircle className="h-20 w-20 text-red-500" />
            )}
          </div>

          <h3 className={`text-3xl font-bold text-center mb-2 ${
            isPotable ? 'text-green-800' : 'text-red-800'
          }`}>
            {isPotable ? '✅ Water is POTABLE' : '❌ Water is NOT POTABLE'}
          </h3>

          <p className={`text-center text-lg ${
            isPotable ? 'text-green-700' : 'text-red-700'
          }`}>
            {prediction.message}
          </p>
        </div>
      </div>

      {/* Confidence Score */}
      <div className="bg-white border border-gray-200 rounded-xl p-6">
        <h4 className="text-sm font-semibold text-gray-600 mb-4 uppercase tracking-wide">
          Confidence Score
        </h4>
        <ConfidenceGauge 
          confidence={prediction.confidence}
          isPotable={isPotable}
        />
      </div>

      {/* Probability Breakdown */}
      <div className="bg-white border border-gray-200 rounded-xl p-6">
        <h4 className="text-sm font-semibold text-gray-600 mb-4 uppercase tracking-wide">
          Probability Breakdown
        </h4>
        
        <div className="space-y-4">
          {/* Not Potable Probability */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-2">
                <TrendingDown className="h-4 w-4 text-red-500" />
                <span className="text-sm font-medium text-gray-700">Not Potable</span>
              </div>
              <span className="text-sm font-bold text-gray-900">
                {prediction.probability_not_potable.toFixed(2)}%
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
              <div
                className="bg-gradient-to-r from-red-400 to-red-600 h-full rounded-full transition-all duration-500 ease-out"
                style={{ width: `${prediction.probability_not_potable}%` }}
              />
            </div>
          </div>

          {/* Potable Probability */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-2">
                <TrendingUp className="h-4 w-4 text-green-500" />
                <span className="text-sm font-medium text-gray-700">Potable</span>
              </div>
              <span className="text-sm font-bold text-gray-900">
                {prediction.probability_potable.toFixed(2)}%
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
              <div
                className="bg-gradient-to-r from-green-400 to-green-600 h-full rounded-full transition-all duration-500 ease-out"
                style={{ width: `${prediction.probability_potable}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Risk Level Badge */}
      <div className="bg-white border border-gray-200 rounded-xl p-6">
        <h4 className="text-sm font-semibold text-gray-600 mb-4 uppercase tracking-wide">
          Risk Assessment
        </h4>
        
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <AlertTriangle className={`h-6 w-6 ${
              riskColor === 'green' ? 'text-green-500' :
              riskColor === 'yellow' ? 'text-yellow-500' :
              'text-red-500'
            }`} />
            <span className="text-gray-700 font-medium">Risk Level:</span>
          </div>
          
          <div className={`px-4 py-2 rounded-full font-bold text-sm ${
            riskColor === 'green' ? 'bg-green-100 text-green-800' :
            riskColor === 'yellow' ? 'bg-yellow-100 text-yellow-800' :
            'bg-red-100 text-red-800'
          }`}>
            {prediction.risk_level}
          </div>
        </div>

        {/* Risk Explanation */}
        <div className={`mt-4 p-4 rounded-lg ${
          riskColor === 'green' ? 'bg-green-50 border border-green-200' :
          riskColor === 'yellow' ? 'bg-yellow-50 border border-yellow-200' :
          'bg-red-50 border border-red-200'
        }`}>
          <p className={`text-sm ${
            riskColor === 'green' ? 'text-green-800' :
            riskColor === 'yellow' ? 'text-yellow-800' :
            'text-red-800'
          }`}>
            {prediction.risk_level === 'LOW' && '✓ Water quality meets safety standards with high confidence.'}
            {prediction.risk_level === 'MEDIUM' && '⚠ Further testing recommended for verification.'}
            {prediction.risk_level === 'HIGH' && '⚠ Water does not meet safety standards. Do not consume.'}
          </p>
        </div>
      </div>

      {/* Add this after the Risk Assessment section */}

      {/* Data Collection Notice */}
      {prediction.saved_to_dataset && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
          <div className="flex items-start space-x-3">
            <div className="flex-shrink-0">
              <svg className="h-6 w-6 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-blue-900">
                Added to Training Dataset
              </h4>
              <p className="text-sm text-blue-700 mt-1">
                This high-confidence prediction (≥70%) has been saved to help improve 
                the model's accuracy over time through continuous learning.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Input Summary (Collapsible) */}
      <details className="bg-gray-50 border border-gray-200 rounded-xl overflow-hidden">
        <summary className="px-6 py-4 cursor-pointer font-medium text-gray-700 hover:bg-gray-100 transition-colors">
          View Input Parameters
        </summary>
        <div className="px-6 py-4 border-t border-gray-200 grid grid-cols-2 gap-3 text-sm">
          {Object.entries(prediction.input_parameters).map(([key, value]) => (
            <div key={key} className="flex justify-between items-center py-2 px-3 bg-white rounded border border-gray-200">
              <span className="text-gray-600 capitalize">{key.replace('_', ' ')}:</span>
              <span className="font-semibold text-gray-900">{value}</span>
            </div>
          ))}
        </div>
      </details>

      {/* Recommendation Box */}
      <div className={`rounded-xl p-6 ${
        isPotable 
          ? 'bg-gradient-to-r from-blue-50 to-cyan-50 border border-blue-200' 
          : 'bg-gradient-to-r from-orange-50 to-red-50 border border-orange-200'
      }`}>
        <h4 className="font-bold text-gray-900 mb-2 flex items-center">
          <span className="text-xl mr-2">💡</span>
          Recommendation
        </h4>
        <p className="text-sm text-gray-700">
          {isPotable ? (
            <>
              This water sample shows favorable characteristics for drinking. However, this is a 
              predictive analysis and should not replace professional water testing for critical applications.
            </>
          ) : (
            <>
              This water sample does not meet the predicted safety standards for drinking. 
              We strongly recommend professional laboratory testing before consumption.
            </>
          )}
        </p>
      </div>
    </div>
  );
};

export default ResultDisplay;