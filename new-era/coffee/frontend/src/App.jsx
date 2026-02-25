import CoffeeDashboard from '../src/components/Dashboard'
import CoffeeDataEntry from  '../src/components/Coffee_dataEntry'


import React, { useState } from 'react';
import { LayoutDashboard, FileInput } from 'lucide-react';



const App = () => {
  const [showDashboard, setShowDashboard] = useState(true);

  return (
    <div className="min-h-screen bg-gradient-to-br from-stone-900 via-amber-950 to-stone-900">
      {/* Toggle Button */}
      <div className="fixed top-6 right-6 z-50">
        <button
          onClick={() => setShowDashboard(!showDashboard)}
          className="bg-amber-600 hover:bg-amber-700 text-white font-semibold px-6 py-3 rounded-xl shadow-lg flex items-center gap-3 transition-all duration-300 hover:scale-105 backdrop-blur-sm border border-amber-500/30"
        >
          {showDashboard ? (
            <>
              <FileInput className="w-5 h-5" />
              Add Entry
            </>
          ) : (
            <>
              <LayoutDashboard className="w-5 h-5" />
              View Dashboard
            </>
          )}
        </button>
      </div>

      {/* Content */}
      <div className="transition-all duration-500">
        {showDashboard ? <CoffeeDashboard /> : <CoffeeDataEntry />}
      </div>
    </div>
  );
};

export default App;
