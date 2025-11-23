import React, { useState } from 'react';
import { HashRouter, Routes, Route } from 'react-router-dom';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './pages/Dashboard';
import { Generator } from './pages/Generator';
import { Analytics } from './pages/Analytics';
import { Calendar } from './pages/Calendar';
import { Chatbot } from './pages/Chatbot';
import { Visualizer } from './pages/Visualizer';
import { Ideas } from './pages/Ideas';
import { Settings } from './pages/Settings';
import { Menu } from 'lucide-react';

const App: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <HashRouter>
      <div className="flex min-h-screen bg-slate-50">
        {/* Navigation Sidebar */}
        <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Mobile Header */}
          <div className="lg:hidden h-16 bg-white border-b border-slate-200 flex items-center px-4 justify-between shadow-sm z-10">
            <div className="font-bold text-xl text-slate-800">LinkGenie</div>
            <button 
              onClick={() => setMobileOpen(true)}
              className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-6 h-6" />
            </button>
          </div>

          {/* Page Content */}
          <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto h-[calc(100vh-4rem)] lg:h-screen">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/ideas" element={<Ideas />} />
              <Route path="/generate" element={<Generator />} />
              <Route path="/chat" element={<Chatbot />} />
              <Route path="/visualizer" element={<Visualizer />} />
              <Route path="/calendar" element={<Calendar />} />
              <Route path="/analytics" element={<Analytics />} />
              <Route path="/settings" element={<Settings />} />
            </Routes>
          </main>
        </div>
      </div>
    </HashRouter>
  );
};

export default App;