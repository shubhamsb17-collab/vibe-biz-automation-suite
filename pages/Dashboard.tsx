import React from 'react';
import { TrendingUp, Users, Eye, CheckCircle } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

const StatCard = ({ title, value, change, icon: Icon, color }: any) => (
  <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-start justify-between hover:shadow-md transition-shadow">
    <div>
      <p className="text-sm font-medium text-slate-500">{title}</p>
      <h3 className="text-2xl font-bold text-slate-900 mt-1">{value}</h3>
      <div className={`flex items-center mt-2 text-xs font-medium ${change.startsWith('+') ? 'text-green-600' : 'text-red-600'}`}>
        <span className="bg-green-50 px-1.5 py-0.5 rounded">{change}</span>
        <span className="text-slate-400 ml-1.5">vs last week</span>
      </div>
    </div>
    <div className={`p-3 rounded-lg ${color}`}>
      <Icon className="w-5 h-5 text-white" />
    </div>
  </div>
);

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Welcome back, Alex! 👋</h1>
          <p className="text-slate-500 mt-1">Here's what's happening with your LinkedIn growth today.</p>
        </div>
        <Link 
          to="/generate"
          className="inline-flex items-center justify-center px-5 py-2.5 bg-blue-600 text-white font-medium text-sm rounded-lg hover:bg-blue-700 transition-colors shadow-sm focus:ring-4 focus:ring-blue-100"
        >
          Create New Post
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Total Impressions" value="42.5k" change="+12.5%" icon={Eye} color="bg-blue-500" />
        <StatCard title="Total Engagement" value="1,240" change="+8.2%" icon={TrendingUp} color="bg-indigo-500" />
        <StatCard title="Profile Views" value="856" change="+3.1%" icon={Users} color="bg-violet-500" />
        <StatCard title="Posts Published" value="12" change="+2" icon={CheckCircle} color="bg-emerald-500" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Activity */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm">
          <div className="p-6 border-b border-slate-100 flex justify-between items-center">
            <h3 className="font-semibold text-slate-800">Recent Activity</h3>
            <Link to="/analytics" className="text-sm text-blue-600 hover:text-blue-700 font-medium">View All</Link>
          </div>
          <div className="p-6">
            <div className="space-y-6">
              {[
                { title: "The future of AI in Marketing", date: "Today, 9:00 AM", status: "Scheduled", stats: "N/A" },
                { title: "5 Tips for Remote Leadership", date: "Yesterday", status: "Published", stats: "2.4k views" },
                { title: "Why I switched to TypeScript", date: "Oct 24", status: "Published", stats: "5.1k views" },
                { title: "My failures in 2024", date: "Oct 22", status: "Draft", stats: "N/A" },
              ].map((post, i) => (
                <div key={i} className="flex items-center justify-between group">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors">
                      <TrendingUp className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="font-medium text-slate-900">{post.title}</p>
                      <p className="text-xs text-slate-500">{post.date} • {post.stats}</p>
                    </div>
                  </div>
                  <span className={`text-xs font-medium px-2.5 py-1 rounded-full 
                    ${post.status === 'Published' ? 'bg-green-100 text-green-700' : 
                      post.status === 'Scheduled' ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-600'}`}>
                    {post.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Quick Tips / Sidebar content */}
        <div className="bg-gradient-to-br from-blue-600 to-indigo-700 rounded-xl shadow-sm text-white p-6 flex flex-col justify-between">
          <div>
            <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center mb-4 backdrop-blur-sm">
              <CheckCircle className="w-6 h-6 text-white" />
            </div>
            <h3 className="text-lg font-bold mb-2">Optimize your profile</h3>
            <p className="text-blue-100 text-sm leading-relaxed">
              Your profile views are up 3.1%. To convert more visitors, try updating your headline to be more outcome-focused.
            </p>
          </div>
          <button 
            onClick={() => navigate('/ideas')}
            className="mt-6 w-full py-2.5 bg-white text-blue-600 text-sm font-semibold rounded-lg hover:bg-blue-50 transition-colors"
          >
            View Suggestions
          </button>
        </div>
      </div>
    </div>
  );
};