import React, { useState } from 'react';
import { Heart, Activity, TrendingUp, AlertCircle, CheckCircle, Stethoscope } from 'lucide-react';

const HeartDiseasePredictor = () => {
  const [formData, setFormData] = useState({
    Age: '',
    Sex: 'M',
    ChestPainType: 'ATA',
    RestingBP: '',
    Cholesterol: '',
    FastingBS: '0',
    RestingECG: 'Normal',
    MaxHR: '',
    ExerciseAngina: 'N',
    Oldpeak: '',
    ST_Slope: 'Up'
  });

  const [prediction, setPrediction] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    setError(null);
  };

  const validateForm = () => {
    const requiredFields = ['Age', 'RestingBP', 'Cholesterol', 'MaxHR', 'Oldpeak'];
    const emptyFields = requiredFields.filter(field => !formData[field]);
    
    if (emptyFields.length > 0) {
      setError(`Please fill in: ${emptyFields.join(', ')}`);
      return false;
    }

    if (parseInt(formData.Age) < 1 || parseInt(formData.Age) > 120) {
      setError('Age must be between 1 and 120');
      return false;
    }

    if (parseInt(formData.RestingBP) < 0 || parseInt(formData.RestingBP) > 300) {
      setError('Resting BP must be between 0 and 300');
      return false;
    }

    if (parseInt(formData.Cholesterol) < 0 || parseInt(formData.Cholesterol) > 600) {
      setError('Cholesterol must be between 0 and 600');
      return false;
    }

    if (parseInt(formData.MaxHR) < 60 || parseInt(formData.MaxHR) > 220) {
      setError('Max HR must be between 60 and 220');
      return false;
    }

    if (parseFloat(formData.Oldpeak) < -10 || parseFloat(formData.Oldpeak) > 10) {
      setError('Oldpeak must be between -10 and 10');
      return false;
    }

    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      return;
    }

    setIsLoading(true);
    setError(null);
    
    try {
      const payload = {
        Age: parseInt(formData.Age),
        Sex: formData.Sex,
        ChestPainType: formData.ChestPainType,
        RestingBP: parseInt(formData.RestingBP),
        Cholesterol: parseInt(formData.Cholesterol),
        FastingBS: parseInt(formData.FastingBS),
        RestingECG: formData.RestingECG,
        MaxHR: parseInt(formData.MaxHR),
        ExerciseAngina: formData.ExerciseAngina,
        Oldpeak: parseFloat(formData.Oldpeak),
        ST_Slope: formData.ST_Slope
      };

      const response = await fetch('http://127.0.0.1:8000/predict', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Prediction failed');
      }

      const result = await response.json();
      setPrediction(result);
    } catch (err) {
      console.error('Error:', err);
      setError(err.message || 'Failed to connect to the server. Please ensure the backend is running on http://127.0.0.1:8000');
    } finally {
      setIsLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      Age: '',
      Sex: 'M',
      ChestPainType: 'ATA',
      RestingBP: '',
      Cholesterol: '',
      FastingBS: '0',
      RestingECG: 'Normal',
      MaxHR: '',
      ExerciseAngina: 'N',
      Oldpeak: '',
      ST_Slope: 'Up'
    });
    setPrediction(null);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-pink-50 to-rose-50">
      <div className="fixed inset-0 overflow-hidden pointer-events-none opacity-10">
        <Heart className="absolute top-20 left-10 w-16 h-16 text-red-400 animate-pulse" />
        <Heart className="absolute top-40 right-20 w-12 h-12 text-pink-400 animate-pulse" style={{animationDelay: '0.5s'}} />
        <Heart className="absolute bottom-32 left-1/4 w-20 h-20 text-rose-400 animate-pulse" style={{animationDelay: '1s'}} />
        <Heart className="absolute bottom-20 right-1/3 w-14 h-14 text-red-300 animate-pulse" style={{animationDelay: '1.5s'}} />
      </div>

      <div className="relative z-10 container mx-auto px-4 py-8 max-w-6xl">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <div className="relative">
              <Heart className="w-20 h-20 text-red-500 fill-red-500 animate-pulse" />
              <Activity className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-10 h-10 text-white" />
            </div>
          </div>
          <h1 className="text-5xl font-bold text-red-600 mb-2">Heart Disease Predictor</h1>
          <p className="text-gray-600 text-lg">AI-Powered Cardiovascular Risk Assessment</p>
          <div className="flex items-center justify-center gap-2 mt-3 text-sm text-gray-500">
            <Stethoscope className="w-4 h-4" />
            <span>Accuracy: 90.22% | ROC-AUC: 94.51%</span>
          </div>
        </div>

        {error && (
          <div className="mb-6 bg-red-50 border-2 border-red-200 rounded-xl p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-red-800 font-semibold">Error</p>
              <p className="text-red-700 text-sm">{error}</p>
            </div>
            <button onClick={() => setError(null)} className="text-red-400 hover:text-red-600">×</button>
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl shadow-2xl p-8 border-2 border-red-100">
            <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-2">
              <Activity className="w-6 h-6 text-red-500" />
              Patient Information
            </h2>
            
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Age *</label>
                  <input
                    type="number"
                    name="Age"
                    value={formData.Age}
                    onChange={handleInputChange}
                    placeholder="e.g., 40"
                    min="1"
                    max="120"
                    className="w-full px-4 py-2 border-2 border-gray-200 rounded-lg focus:border-red-400 focus:outline-none transition"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Sex</label>
                  <select
                    name="Sex"
                    value={formData.Sex}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2 border-2 border-gray-200 rounded-lg focus:border-red-400 focus:outline-none transition"
                  >
                    <option value="M">Male</option>
                    <option value="F">Female</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Chest Pain Type</label>
                <select
                  name="ChestPainType"
                  value={formData.ChestPainType}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2 border-2 border-gray-200 rounded-lg focus:border-red-400 focus:outline-none transition"
                >
                  <option value="ATA">Atypical Angina</option>
                  <option value="NAP">Non-Anginal Pain</option>
                  <option value="ASY">Asymptomatic</option>
                  <option value="TA">Typical Angina</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Resting BP * (mmHg)</label>
                  <input
                    type="number"
                    name="RestingBP"
                    value={formData.RestingBP}
                    onChange={handleInputChange}
                    placeholder="e.g., 140"
                    min="0"
                    max="300"
                    className="w-full px-4 py-2 border-2 border-gray-200 rounded-lg focus:border-red-400 focus:outline-none transition"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Cholesterol * (mg/dl)</label>
                  <input
                    type="number"
                    name="Cholesterol"
                    value={formData.Cholesterol}
                    onChange={handleInputChange}
                    placeholder="e.g., 289"
                    min="0"
                    max="600"
                    className="w-full px-4 py-2 border-2 border-gray-200 rounded-lg focus:border-red-400 focus:outline-none transition"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Fasting Blood Sugar</label>
                  <select
                    name="FastingBS"
                    value={formData.FastingBS}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2 border-2 border-gray-200 rounded-lg focus:border-red-400 focus:outline-none transition"
                  >
                    <option value="0">Normal (&lt; 120 mg/dl)</option>
                    <option value="1">High (&gt; 120 mg/dl)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Resting ECG</label>
                  <select
                    name="RestingECG"
                    value={formData.RestingECG}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2 border-2 border-gray-200 rounded-lg focus:border-red-400 focus:outline-none transition"
                  >
                    <option value="Normal">Normal</option>
                    <option value="ST">ST-T Wave Abnormality</option>
                    <option value="LVH">Left Ventricular Hypertrophy</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Maximum Heart Rate * (bpm)</label>
                <input
                  type="number"
                  name="MaxHR"
                  value={formData.MaxHR}
                  onChange={handleInputChange}
                  placeholder="e.g., 172"
                  min="60"
                  max="220"
                  className="w-full px-4 py-2 border-2 border-gray-200 rounded-lg focus:border-red-400 focus:outline-none transition"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Exercise Angina</label>
                  <select
                    name="ExerciseAngina"
                    value={formData.ExerciseAngina}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2 border-2 border-gray-200 rounded-lg focus:border-red-400 focus:outline-none transition"
                  >
                    <option value="N">No</option>
                    <option value="Y">Yes</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Oldpeak * (ST depression)</label>
                  <input
                    type="number"
                    step="0.1"
                    name="Oldpeak"
                    value={formData.Oldpeak}
                    onChange={handleInputChange}
                    placeholder="e.g., 0.0"
                    min="-10"
                    max="10"
                    className="w-full px-4 py-2 border-2 border-gray-200 rounded-lg focus:border-red-400 focus:outline-none transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">ST Slope</label>
                <select
                  name="ST_Slope"
                  value={formData.ST_Slope}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2 border-2 border-gray-200 rounded-lg focus:border-red-400 focus:outline-none transition"
                >
                  <option value="Up">Upsloping</option>
                  <option value="Flat">Flat</option>
                  <option value="Down">Downsloping</option>
                </select>
              </div>

              <div className="flex gap-4 pt-4">
                <button
                  onClick={handleSubmit}
                  disabled={isLoading}
                  className="flex-1 bg-gradient-to-r from-red-500 to-pink-500 text-white font-bold py-3 rounded-lg hover:from-red-600 hover:to-pink-600 transition transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
                >
                  {isLoading ? (
                    <span className="flex items-center justify-center gap-2">
                      <Activity className="w-5 h-5 animate-spin" />
                      Analyzing...
                    </span>
                  ) : (
                    <span className="flex items-center justify-center gap-2">
                      <Heart className="w-5 h-5" />
                      Predict Risk
                    </span>
                  )}
                </button>
                <button
                  onClick={resetForm}
                  className="px-6 py-3 border-2 border-gray-300 text-gray-700 font-semibold rounded-lg hover:bg-gray-50 transition"
                >
                  Reset
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            {prediction ? (
              <>
                <div className={`bg-gradient-to-br ${
                  prediction.hasDisease 
                    ? 'from-red-500 to-rose-600' 
                    : 'from-green-500 to-emerald-600'
                } rounded-2xl shadow-2xl p-8 text-white transform transition hover:scale-105`}>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-2xl font-bold">Prediction Result</h3>
                    {prediction.hasDisease ? (
                      <AlertCircle className="w-12 h-12" />
                    ) : (
                      <CheckCircle className="w-12 h-12" />
                    )}
                  </div>
                  
                  <div className="text-center py-6">
                    <div className="text-6xl font-bold mb-2">
                      {(prediction.probability * 100).toFixed(1)}%
                    </div>
                    <div className="text-xl font-semibold opacity-90">
                      {prediction.hasDisease ? 'Heart Disease Detected' : 'No Heart Disease'}
                    </div>
                  </div>

                  <div className="mt-6 pt-6 border-t border-white/20 space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-sm opacity-80">Risk Level:</span>
                      <span className="text-lg font-bold">{prediction.riskLevel}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm opacity-80">Model Confidence:</span>
                      <span className="text-lg font-bold">{(prediction.confidence * 100).toFixed(1)}%</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm opacity-80">Risk Score:</span>
                      <span className="text-lg font-bold">{prediction.hasDisease ? `${(prediction.probability * 10).toFixed(1)}/10` : `${((1-prediction.probability) * 10).toFixed(1)}/10 Healthy`}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-2xl shadow-xl p-6 border-2 border-gray-100">
                  <h4 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-red-500" />
                    Detailed Analysis
                  </h4>
                  
                  <div className="space-y-4">
                    <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-lg border border-blue-200">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm font-semibold text-gray-700">Prediction Status</span>
                        <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                          prediction.hasDisease ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
                        }`}>
                          {prediction.hasDisease ? 'Heart Disease Detected' : 'No Heart Disease'}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">Model Confidence</span>
                        <span className="text-lg font-bold text-indigo-600">
                          {(prediction.confidence * 100).toFixed(2)}%
                        </span>
                      </div>
                    </div>

                    <div className="bg-gradient-to-r from-purple-50 to-pink-50 p-4 rounded-lg border border-purple-200">
                      <h5 className="text-sm font-semibold text-gray-700 mb-3">Probability Breakdown</h5>
                      <div className="space-y-3">
                        <div>
                          <div className="flex justify-between text-sm mb-1">
                            <span className="text-gray-600">No Disease</span>
                            <span className="font-semibold text-green-600">
                              {((1 - prediction.probability) * 100).toFixed(2)}%
                            </span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                            <div 
                              className="bg-gradient-to-r from-green-400 to-green-600 h-full rounded-full transition-all duration-1000"
                              style={{ width: `${(1 - prediction.probability) * 100}%` }}
                            />
                          </div>
                        </div>

                        <div>
                          <div className="flex justify-between text-sm mb-1">
                            <span className="text-gray-600">Disease Present</span>
                            <span className="font-semibold text-red-600">
                              {(prediction.probability * 100).toFixed(2)}%
                            </span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                            <div 
                              className="bg-gradient-to-r from-red-400 to-red-600 h-full rounded-full transition-all duration-1000"
                              style={{ width: `${prediction.probability * 100}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="bg-gradient-to-r from-amber-50 to-orange-50 p-4 rounded-lg border border-amber-200">
                      <div className="grid grid-cols-2 gap-3 text-sm">
                        <div>
                          <span className="text-gray-600 block mb-1">Risk Category</span>
                          <span className="font-bold text-amber-700">{prediction.riskLevel}</span>
                        </div>
                        <div>
                          <span className="text-gray-600 block mb-1">Risk Score</span>
                          <span className="font-bold text-amber-700">
                            {prediction.hasDisease ? `${(prediction.probability * 10).toFixed(1)}/10` : `${((1-prediction.probability) * 10).toFixed(1)}/10`}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {prediction.riskFactors && Object.keys(prediction.riskFactors).length > 0 && (
                  <div className="bg-white rounded-2xl shadow-xl p-6 border-2 border-orange-100">
                    <h4 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                      <AlertCircle className="w-5 h-5 text-orange-500" />
                      Identified Risk Factors
                    </h4>
                    <ul className="space-y-2 text-sm text-gray-700">
                      {Object.values(prediction.riskFactors).map((factor, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="text-orange-500 mt-1">•</span>
                          <span>{factor}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="bg-white rounded-2xl shadow-xl p-6 border-2 border-gray-100">
                  <h4 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                    <Stethoscope className="w-5 h-5 text-red-500" />
                    Recommendations
                  </h4>
                  <ul className="space-y-2 text-sm text-gray-700">
                    {prediction.hasDisease ? (
                      <>
                        <li className="flex items-start gap-2">
                          <span className="text-red-500 mt-1">•</span>
                          <span>Consult a cardiologist immediately for further evaluation</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-red-500 mt-1">•</span>
                          <span>Schedule comprehensive cardiac testing</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-red-500 mt-1">•</span>
                          <span>Monitor blood pressure and cholesterol regularly</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-red-500 mt-1">•</span>
                          <span>Adopt heart-healthy lifestyle changes immediately</span>
                        </li>
                      </>
                    ) : (
                      <>
                        <li className="flex items-start gap-2">
                          <span className="text-green-500 mt-1">•</span>
                          <span>Maintain regular health checkups and monitoring</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-green-500 mt-1">•</span>
                          <span>Continue healthy diet and exercise routine</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-green-500 mt-1">•</span>
                          <span>Keep cholesterol and blood pressure in healthy range</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-green-500 mt-1">•</span>
                          <span>Annual cardiovascular screening recommended</span>
                        </li>
                      </>
                    )}
                  </ul>
                </div>
              </>
            ) : (
              <div className="bg-white rounded-2xl shadow-xl p-12 border-2 border-dashed border-gray-300 text-center">
                <Heart className="w-24 h-24 text-gray-300 mx-auto mb-6" />
                <h3 className="text-2xl font-bold text-gray-400 mb-2">No Prediction Yet</h3>
                <p className="text-gray-500">Fill in the patient information and click "Predict Risk" to get results</p>
              </div>
            )}
          </div>
        </div>

        <div className="mt-8 bg-yellow-50 border-2 border-yellow-200 rounded-xl p-4 text-center">
          <p className="text-sm text-yellow-800">
            <strong>Medical Disclaimer:</strong> This tool is for educational purposes only and should not replace professional medical advice. 
            Always consult with a qualified healthcare provider for proper diagnosis and treatment.
          </p>
        </div>
      </div>
    </div>
  );
};

export default HeartDiseasePredictor;