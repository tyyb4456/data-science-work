import React, { useState, useEffect } from 'react';
import { Clock, RefreshCw, Database, TrendingUp, AlertCircle } from 'lucide-react';
import axios from 'axios';

const SchedulerStatus = () => {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [retraining, setRetraining] = useState(false);

  const fetchStatus = async () => {
    setLoading(true);
    try {
      const response = await axios.get('http://localhost:8000/scheduler/status');
      setStatus(response.data);
    } catch (error) {
      console.error('Error fetching scheduler status:', error);
    } finally {
      setLoading(false);
    }
  };

  const triggerRetrain = async () => {
    setRetraining(true);
    try {
      const response = await axios.post('http://localhost:8000/scheduler/trigger-retrain');
      alert(response.data.message);
      fetchStatus();
    } catch (error) {
      alert('Failed to trigger retraining: ' + error.message);
    } finally {
      setRetraining(false);
    }
  };

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, []);

  if (!status) {
    return (
      <div className="bg-white rounded-xl shadow-lg p-6">
        <div className="animate-pulse">Loading scheduler status...</div>
      </div>
    );
  }

  const dataStats = status.data_collection;
  const schedulerInfo = status.scheduler;
  const progress = (dataStats.high_confidence_count / schedulerInfo.min_samples_required) * 100;

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-bold text-gray-900 flex items-center">
          <Clock className="h-6 w-6 mr-2 text-blue-500" />
          Automatic Learning System
        </h3>
        <button
          onClick={fetchStatus}
          disabled={loading}
          className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
        >
          <RefreshCw className={`h-5 w-5 text-gray-600 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Scheduler Status */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="bg-green-50 rounded-lg p-4 border border-green-200">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-green-700">Scheduler Status</span>
            <div className={`h-3 w-3 rounded-full ${schedulerInfo.scheduler_running ? 'bg-green-500 animate-pulse' : 'bg-gray-400'}`}></div>
          </div>
          <p className="text-2xl font-bold text-green-900 mt-2">
            {schedulerInfo.scheduler_running ? 'Active' : 'Inactive'}
          </p>
        </div>

        <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
          <span className="text-sm font-medium text-blue-700">Data Collected</span>
          <p className="text-2xl font-bold text-blue-900 mt-2">
            {dataStats.high_confidence_count} / {schedulerInfo.min_samples_required}
          </p>
          <div className="w-full bg-blue-200 rounded-full h-2 mt-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${Math.min(progress, 100)}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Collection Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-gray-50 rounded-lg p-3 text-center">
          <Database className="h-5 w-5 text-gray-600 mx-auto mb-1" />
          <p className="text-xs text-gray-600">Total Predictions</p>
          <p className="text-lg font-bold text-gray-900">{dataStats.total_predictions}</p>
        </div>
        
        <div className="bg-green-50 rounded-lg p-3 text-center">
          <TrendingUp className="h-5 w-5 text-green-600 mx-auto mb-1" />
          <p className="text-xs text-green-700">Potable</p>
          <p className="text-lg font-bold text-green-900">{dataStats.potable_predictions}</p>
        </div>
        
        <div className="bg-red-50 rounded-lg p-3 text-center">
          <AlertCircle className="h-5 w-5 text-red-600 mx-auto mb-1" />
          <p className="text-xs text-red-700">Not Potable</p>
          <p className="text-lg font-bold text-red-900">{dataStats.not_potable_predictions}</p>
        </div>
        
        <div className="bg-purple-50 rounded-lg p-3 text-center">
          <span className="text-2xl">📊</span>
          <p className="text-xs text-purple-700">Avg Confidence</p>
          <p className="text-lg font-bold text-purple-900">{dataStats.average_confidence?.toFixed(1)}%</p>
        </div>
      </div>

      {/* Next Scheduled Jobs */}
      <div className="mb-6">
        <h4 className="text-sm font-semibold text-gray-700 mb-3">Scheduled Jobs</h4>
        <div className="space-y-2">
          {schedulerInfo.scheduled_jobs?.map((job, index) => (
            <div key={index} className="flex items-center justify-between bg-gray-50 rounded-lg p-3">
              <div>
                <p className="text-sm font-medium text-gray-900">{job.name}</p>
                <p className="text-xs text-gray-500">{job.id}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-gray-600">Next run:</p>
                <p className="text-sm font-medium text-gray-900">
                  {job.next_run ? new Date(job.next_run).toLocaleString() : 'Not scheduled'}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Manual Retrain Button */}
      <button
        onClick={triggerRetrain}
        disabled={retraining || schedulerInfo.retraining_in_progress}
        className={`w-full flex items-center justify-center px-6 py-3 rounded-lg font-medium transition-all ${
          retraining || schedulerInfo.retraining_in_progress
            ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
            : 'bg-gradient-to-r from-purple-600 to-blue-600 text-white hover:from-purple-700 hover:to-blue-700 hover:shadow-lg'
        }`}
      >
        {retraining || schedulerInfo.retraining_in_progress ? (
          <>
            <RefreshCw className="h-5 w-5 mr-2 animate-spin" />
            Retraining in Progress...
          </>
        ) : (
          <>
            <RefreshCw className="h-5 w-5 mr-2" />
            Trigger Manual Retrain
          </>
        )}
      </button>

      {schedulerInfo.last_retrain_time && (
        <p className="text-xs text-gray-500 text-center mt-3">
          Last retrained: {new Date(schedulerInfo.last_retrain_time).toLocaleString()}
        </p>
      )}
    </div>
  );
};

export default SchedulerStatus;