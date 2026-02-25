import React, { useState, useEffect } from 'react';
import { AlertCircle, Activity, Droplet } from 'lucide-react';
import InputForm from './components/InputForm';
import ResultDisplay from './components/ResultDisplay';
import { healthCheck } from './services/api';
import { SAMPLE_PRESETS } from './utils/constants';
import SchedulerStatus from './components/SchedulerStatus';

// Add this section after the main grid layout:

{/* Scheduler Status Dashboard */ }


function App() {
  const [formData, setFormData] = useState({
    ph: 7.0,
    hardness: 200,
    solids: 20000,
    chloramines: 7.0,
    sulfate: 300,
    conductivity: 400,
    organic_carbon: 12,
    trihalomethanes: 65,
    turbidity: 3.5
  });

  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [apiStatus, setApiStatus] = useState({ status: 'checking', message: '' });

  // Check API health on mount
  useEffect(() => {
    checkApiHealth();
  }, []);

  const checkApiHealth = async () => {
    try {
      const response = await healthCheck();
      if (response.model_loaded) {
        setApiStatus({ status: 'connected', message: 'API Connected' });
      } else {
        setApiStatus({ status: 'error', message: 'Model not loaded' });
      }
    } catch (err) {
      setApiStatus({ status: 'error', message: 'API Disconnected' });
    }
  };

  const handleInputChange = (name, value) => {
    setFormData(prev => ({
      ...prev,
      [name]: parseFloat(value) || 0
    }));
    // Clear prediction when input changes
    if (prediction) {
      setPrediction(null);
    }
  };

  const handlePresetLoad = (presetKey) => {
    const preset = SAMPLE_PRESETS[presetKey];
    if (preset) {
      setFormData(preset.data);
      setPrediction(null);
      setError(null);
    }
  };

  const handleReset = () => {
    setFormData({
      ph: 7.0,
      hardness: 200,
      solids: 20000,
      chloramines: 7.0,
      sulfate: 350,
      conductivity: 400,
      organic_carbon: 12,
      trihalomethanes: 70,
      turbidity: 3.5
    });
    setPrediction(null);
    setError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setPrediction(null);

    try {
      const { predictPotability } = await import('./services/api');
      const result = await predictPotability(formData);
      setPrediction(result);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to get prediction. Please try again.');
      console.error('Prediction error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-cyan-50 to-teal-50">
      {/* Header */}
      <header className="bg-white shadow-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="bg-blue-500 p-2 rounded-lg">
                <Droplet className="h-8 w-8 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  Water Potability Checker
                </h1>
                <p className="text-sm text-gray-500">
                  AI-powered water quality analysis
                </p>
              </div>
            </div>

            {/* API Status Indicator */}
            <div className="flex items-center space-x-2">
              <div className={`flex items-center space-x-2 px-3 py-1.5 rounded-full text-sm ${apiStatus.status === 'connected'
                  ? 'bg-green-100 text-green-700'
                  : apiStatus.status === 'checking'
                    ? 'bg-yellow-100 text-yellow-700'
                    : 'bg-red-100 text-red-700'
                }`}>
                <Activity className={`h-4 w-4 ${apiStatus.status === 'connected' ? 'animate-pulse' : ''
                  }`} />
                <span className="font-medium">{apiStatus.message}</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        {/* API Error Banner */}
        {apiStatus.status === 'error' && (
          <div className="mb-6 bg-red-50 border-l-4 border-red-400 p-4 rounded-r-lg">
            <div className="flex items-start">
              <AlertCircle className="h-5 w-5 text-red-400 mt-0.5 mr-3" />
              <div>
                <h3 className="text-sm font-medium text-red-800">
                  API Connection Error
                </h3>
                <p className="text-sm text-red-700 mt-1">
                  Unable to connect to the backend API. Please ensure the FastAPI server is running on port 8000.
                </p>
                <button
                  onClick={checkApiHealth}
                  className="mt-2 text-sm text-red-800 underline hover:text-red-900"
                >
                  Retry Connection
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Info Banner */}
        <div className="mb-6 bg-blue-50 border-l-4 border-blue-400 p-4 rounded-r-lg">
          <div className="flex items-start">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-blue-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm text-blue-700">
                Enter water quality parameters below to check if the water is safe for drinking.
                Our AI model analyzes 9 key indicators with <strong>78.15% accuracy</strong>.
              </p>
            </div>
          </div>
        </div>

        {/* Preset Buttons */}
        <div className="mb-6 flex flex-wrap gap-3">
          <span className="text-sm font-medium text-gray-700 self-center">Quick Test:</span>
          {Object.entries(SAMPLE_PRESETS).map(([key, preset]) => (
            <button
              key={key}
              onClick={() => handlePresetLoad(key)}
              className="px-4 py-2 bg-white border-2 border-gray-200 rounded-lg text-sm font-medium text-gray-700 hover:border-blue-400 hover:text-blue-600 transition-colors"
            >
              {preset.name}
            </button>
          ))}
        </div>

        {/* Main Grid Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left Column - Input Form */}
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
              <span className="bg-blue-100 text-blue-600 rounded-full w-8 h-8 flex items-center justify-center mr-3 text-sm font-bold">
                1
              </span>
              Enter Water Parameters
            </h2>

            <InputForm
              formData={formData}
              onChange={handleInputChange}
              onSubmit={handleSubmit}
              onReset={handleReset}
              loading={loading}
              disabled={apiStatus.status === 'error'}
            />
          </div>

          {/* Right Column - Results */}
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
              <span className="bg-blue-100 text-blue-600 rounded-full w-8 h-8 flex items-center justify-center mr-3 text-sm font-bold">
                2
              </span>
              Analysis Results
            </h2>

            {loading && (
              <div className="flex flex-col items-center justify-center h-64">
                <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-500 mb-4"></div>
                <p className="text-gray-600 font-medium">Analyzing water quality...</p>
              </div>
            )}

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="flex items-start">
                  <AlertCircle className="h-5 w-5 text-red-500 mt-0.5 mr-3" />
                  <div>
                    <h3 className="text-sm font-medium text-red-800">Error</h3>
                    <p className="text-sm text-red-700 mt-1">{error}</p>
                  </div>
                </div>
              </div>
            )}

            {!loading && !error && !prediction && (
              <div className="flex flex-col items-center justify-center h-64 text-gray-400">
                <Droplet className="h-20 w-20 mb-4 opacity-20" />
                <p className="text-center text-gray-500">
                  Enter water parameters and click "Check Water Quality" to see results
                </p>
              </div>
            )}

            {prediction && !loading && (
              <ResultDisplay prediction={prediction} />
            )}
          </div>
        </div>

        {/* Footer Info */}
        <div className="mt-8 bg-white rounded-xl shadow-lg p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">About This Tool</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm text-gray-600">
            <div>
              <h4 className="font-semibold text-gray-900 mb-2">🤖 ML Model</h4>
              <p>Voting Ensemble combining XGBoost, Random Forest, and LightGBM algorithms</p>
            </div>
            <div>
              <h4 className="font-semibold text-gray-900 mb-2">📊 Accuracy</h4>
              <p>78.15% ROC-AUC score and 70.75% accuracy on test data</p>
            </div>
            <div>
              <h4 className="font-semibold text-gray-900 mb-2">🔬 Features</h4>
              <p>Analyzes 15 engineered features from 9 water quality parameters</p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 mt-12">
        <div className="max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8">
          <p className="text-center text-sm text-gray-500">
            Built with React + FastAPI | Machine Learning Model trained on 3,276 water samples
          </p>
        </div>
      </footer>
      <div className="mt-8">
        <SchedulerStatus />
      </div>
    </div>
  );
}

export default App;