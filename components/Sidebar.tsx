import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, PenTool, Calendar as CalendarIcon, BarChart2, Settings, Linkedin, Bot, Network, Lightbulb } from 'lucide-react';
import { NavItem } from '../types';

const navItems: NavItem[] = [
  { label: 'Dashboard', path: '/', icon: LayoutDashboard },
  { label: 'Idea Hub', path: '/ideas', icon: Lightbulb },
  { label: 'Create Post', path: '/generate', icon: PenTool },
  { label: 'AI Assistant', path: '/chat', icon: Bot },
  { label: 'FlowCraft', path: '/visualizer', icon: Network },
  { label: 'Calendar', path: '/calendar', icon: CalendarIcon },
  { label: 'Analytics', path: '/analytics', icon: BarChart2 },
];

interface SidebarProps {
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, setMobileOpen }) => {
  const location = useLocation();

  return (
    <>
      {/* Mobile Overlay */}
      {mobileOpen && (
        <div 
          className="fixed inset-0 z-20 bg-black bg-opacity-50 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar Container */}
      <aside className={`
        fixed top-0 left-0 z-30 h-screen w-64 bg-white border-r border-slate-200 transition-transform duration-300 ease-in-out
        lg:translate-x-0 lg:static lg:h-auto
        ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="h-full flex flex-col">
          {/* Logo Area */}
          <div className="h-16 flex items-center px-6 border-b border-slate-100">
            <div className="bg-blue-600 p-1.5 rounded-lg mr-3">
               <Linkedin className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold text-slate-800 tracking-tight">LinkGenie</span>
          </div>

          {/* Navigation Links */}
          <nav className="flex-1 py-6 px-3 space-y-1">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileOpen(false)}
                  className={`
                    flex items-center px-3 py-2.5 rounded-lg transition-all duration-200 group
                    ${isActive 
                      ? 'bg-blue-50 text-blue-700' 
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }
                  `}
                >
                  <item.icon className={`w-5 h-5 mr-3 ${isActive ? 'text-blue-600' : 'text-slate-400 group-hover:text-slate-600'}`} />
                  <span className="font-medium text-sm">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* User / Settings Area */}
          <div className="p-4 border-t border-slate-100">
             <Link 
                to="/settings"
                onClick={() => setMobileOpen(false)}
                className="flex items-center w-full px-3 py-2 text-slate-600 hover:bg-slate-50 rounded-lg transition-colors"
             >
                <Settings className="w-5 h-5 mr-3 text-slate-400" />
                <span className="font-medium text-sm">Settings</span>
             </Link>
             <div className="mt-4 flex items-center px-3">
                <img 
                  src="https://picsum.photos/100/100" 
                  alt="User" 
                  className="w-8 h-8 rounded-full object-cover ring-2 ring-slate-100"
                />
                <div className="ml-3">
                  <p className="text-sm font-semibold text-slate-700">Alex Creator</p>
                  <p className="text-xs text-slate-500">Pro Plan</p>
                </div>
             </div>
          </div>
        </div>
      </aside>
    </>
  );
};