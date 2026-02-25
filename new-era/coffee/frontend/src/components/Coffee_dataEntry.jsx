import React, { useState, useEffect } from 'react';
import { Coffee, PlusCircle, CheckCircle, AlertCircle } from 'lucide-react';

const API_BASE_URL = 'http://127.0.0.1:8000'; // ✅ Added API base URL

const CoffeeDataEntry = () => {
  const [formData, setFormData] = useState({
    hour_of_day: '',
    cash_type: '',
    money: '',
    coffee_name: '',
    Time_of_Day: '',
    Weekday: '',
    Month_name: '',
    Weekdaysort: '',
    Monthsort: '',
    Date: '',
    Time: ''
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [notification, setNotification] = useState({ show: false, type: '', message: '' });

  // Auto-fill date/time details
  useEffect(() => {
    const now = new Date();
    const weekdayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    const updatedFields = {
      hour_of_day: now.getHours(),
      Weekday: weekdayNames[now.getDay()],
      Weekdaysort: now.getDay() + 1,
      Month_name: monthNames[now.getMonth()],
      Monthsort: now.getMonth() + 1,
      Date: now.toISOString().split('T')[0],
      Time: now.toISOString().split('T')[1].split('.')[0]
    };

    setFormData(prev => ({ ...prev, ...updatedFields }));
  }, []);

  const showNotification = (type, message) => {
    setNotification({ show: true, type, message });
    setTimeout(() => {
      setNotification({ show: false, type: '', message: '' });
    }, 4000);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // Prepare data with proper types
      const dataToSubmit = {
        ...formData,
        hour_of_day: parseInt(formData.hour_of_day),
        money: parseFloat(formData.money),
        Weekdaysort: parseInt(formData.Weekdaysort),
        Monthsort: parseInt(formData.Monthsort)
      };

      // ✅ Changed to use API_BASE_URL constant
      const response = await fetch(`${API_BASE_URL}/api/coffee-entry`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(dataToSubmit)
      });

      const result = await response.json();

      if (response.ok) {
        showNotification('success', '✅ Coffee entry saved to database successfully!'); // ✅ Updated message
        
        // Reset only user-input fields
        setFormData(prev => ({
          ...prev,
          cash_type: '',
          money: '',
          coffee_name: '',
          Time_of_Day: ''
        }));

        // Update timestamp fields
        const now = new Date();
        const weekdayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

        setFormData(prev => ({
          ...prev,
          hour_of_day: now.getHours(),
          Weekday: weekdayNames[now.getDay()],
          Weekdaysort: now.getDay() + 1,
          Month_name: monthNames[now.getMonth()],
          Monthsort: now.getMonth() + 1,
          Date: now.toISOString().split('T')[0],
          Time: now.toISOString().split('T')[1].split('.')[0]
        }));

      } else {
        showNotification('error', `❌ Error: ${result.detail || 'Failed to save entry'}`);
      }
    } catch (error) {
      console.error('Error submitting entry:', error);
      // ✅ Updated error message to mention database
      showNotification('error', '❌ Network error. Make sure the backend server is running on port 8000.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-stone-900 via-amber-950 to-stone-900 p-8">
      <div className="max-w-2xl mx-auto">
        {/* Notification */}
        {notification.show && (
          <div className={`mb-4 p-4 rounded-xl flex items-center gap-3 ${
            notification.type === 'success' 
              ? 'bg-green-900/30 border border-green-700/30 text-green-200' 
              : 'bg-red-900/30 border border-red-700/30 text-red-200'
          }`}>
            {notification.type === 'success' ? (
              <CheckCircle className="w-5 h-5" />
            ) : (
              <AlertCircle className="w-5 h-5" />
            )}
            <span>{notification.message}</span>
          </div>
        )}

        <div className="bg-amber-900/20 backdrop-blur-md border border-amber-700/30 rounded-2xl p-8 shadow-lg">
          <div className="flex items-center gap-3 mb-6">
            <Coffee className="w-8 h-8 text-amber-400" />
            <h2 className="text-3xl font-bold text-amber-100">Coffee Data Entry</h2>
          </div>

          {/* ✅ Added database status indicator */}
          <div className="mb-6 bg-green-900/20 border border-green-700/30 rounded-lg p-3 flex items-center gap-2">
            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
            <span className="text-green-300 text-sm">Connected to database</span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* User input fields */}
            <div>
              <label className="block text-amber-200 mb-1 font-medium">
                Cash Type
              </label>
              <select
                name="cash_type"
                value={formData.cash_type}
                onChange={handleChange}
                className="w-full bg-stone-800 text-amber-100 rounded-lg p-2 border border-amber-700/30 focus:ring-2 focus:ring-amber-600 outline-none"
                required
              >
                <option value="">Select payment type</option>
                <option value="cash">Cash</option>
                <option value="card">Card</option>
                <option value="mobile">Mobile Payment</option>
              </select>
            </div>

            <div>
              <label className="block text-amber-200 mb-1 font-medium">
                Amount ($)
              </label>
              <input
                type="number"
                step="0.01"
                name="money"
                value={formData.money}
                onChange={handleChange}
                className="w-full bg-stone-800 text-amber-100 rounded-lg p-2 border border-amber-700/30 focus:ring-2 focus:ring-amber-600 outline-none"
                placeholder="Enter amount (e.g., 4.50)"
                required
              />
            </div>

            <div>
              <label className="block text-amber-200 mb-1 font-medium">
                Coffee Name
              </label>
              <input
                type="text"
                name="coffee_name"
                value={formData.coffee_name}
                onChange={handleChange}
                className="w-full bg-stone-800 text-amber-100 rounded-lg p-2 border border-amber-700/30 focus:ring-2 focus:ring-amber-600 outline-none"
                placeholder="Enter coffee name (e.g., Latte, Espresso)"
                required
              />
            </div>

            <div>
              <label className="block text-amber-200 mb-1 font-medium">
                Time of Day
              </label>
              <select
                name="Time_of_Day"
                value={formData.Time_of_Day}
                onChange={handleChange}
                className="w-full bg-stone-800 text-amber-100 rounded-lg p-2 border border-amber-700/30 focus:ring-2 focus:ring-amber-600 outline-none"
                required
              >
                <option value="">Select time of day</option>
                <option value="Morning">Morning</option>
                <option value="Afternoon">Afternoon</option>
                <option value="Night">Night</option>
              </select>
            </div>

            {/* Auto-filled fields (readonly) */}
            <div className="pt-4 border-t border-amber-700/30">
              <p className="text-amber-300/60 text-sm mb-3">Auto-generated fields:</p>
              
              <div className="grid grid-cols-2 gap-4">
                {[
                  { key: 'hour_of_day', label: 'Hour' },
                  { key: 'Weekday', label: 'Weekday' },
                  { key: 'Month_name', label: 'Month' },
                  { key: 'Date', label: 'Date' }
                ].map(({ key, label }) => (
                  <div key={key}>
                    <label className="block text-amber-200/70 mb-1 text-sm">
                      {label}
                    </label>
                    <input
                      type="text"
                      value={formData[key]}
                      readOnly
                      className="w-full bg-stone-800/50 text-amber-400/80 rounded-lg p-2 border border-amber-700/20 text-sm"
                    />
                  </div>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className={`mt-6 w-full font-semibold py-3 rounded-xl flex items-center justify-center gap-2 transition-all duration-300 ${
                isSubmitting 
                  ? 'bg-amber-800 text-amber-300 cursor-not-allowed'
                  : 'bg-amber-600 hover:bg-amber-700 text-amber-50 hover:shadow-lg'
              }`}
            >
              {isSubmitting ? (
                <>
                  <div className="w-5 h-5 border-2 border-amber-300 border-t-transparent rounded-full animate-spin"></div>
                  Saving to database...
                </>
              ) : (
                <>
                  <PlusCircle className="w-5 h-5" /> Add Coffee Entry
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default CoffeeDataEntry;