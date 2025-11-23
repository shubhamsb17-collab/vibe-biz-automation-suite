import React from 'react';
import { Calendar as CalendarIcon, Clock, MoreVertical, Plus } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

const days = [
  { date: 'Today, Oct 26', posts: [
    { time: '09:00 AM', title: 'AI Trends in 2024', status: 'Scheduled', type: 'Short Update', topic: 'AI Trends in 2024' }
  ]},
  { date: 'Tomorrow, Oct 27', posts: [
    { time: '10:30 AM', title: 'Weekly Team Reflection', status: 'Draft', type: 'Storytelling', topic: 'Weekly Team Reflection' }
  ]},
  { date: 'Mon, Oct 29', posts: [] },
  { date: 'Tue, Oct 30', posts: [
    { time: '09:00 AM', title: 'Project Launch Announcement', status: 'Scheduled', type: 'Carousel', topic: 'Project Launch Announcement' },
    { time: '02:00 PM', title: 'Hiring Update', status: 'Draft', type: 'Short Update', topic: 'Hiring Update' }
  ]},
];

export const Calendar: React.FC = () => {
  const navigate = useNavigate();

  const handlePostClick = (post: any) => {
    // Navigate to Generator with pre-filled data
    navigate('/generate', { 
      state: { 
        topic: post.topic,
        format: post.type, // Mapping type to format loosely
        mode: 'edit' 
      } 
    });
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
           <h1 className="text-2xl font-bold text-slate-900">Content Calendar</h1>
           <p className="text-slate-500 mt-1">Plan your consistency.</p>
        </div>
        <Link to="/generate" className="flex items-center bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors shadow-sm">
            <Plus className="w-4 h-4 mr-2" />
            Add Post
        </Link>
      </div>

      <div className="space-y-6">
        {days.map((day, i) => (
          <div key={i} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="bg-slate-50 px-6 py-3 border-b border-slate-100 flex items-center">
              <CalendarIcon className="w-4 h-4 text-slate-500 mr-2" />
              <span className="font-semibold text-slate-700 text-sm">{day.date}</span>
            </div>
            
            {day.posts.length > 0 ? (
              <div className="divide-y divide-slate-100">
                {day.posts.map((post, j) => (
                  <div 
                    key={j} 
                    onClick={() => handlePostClick(post)}
                    className="p-4 flex items-center justify-between hover:bg-blue-50/30 transition-colors group cursor-pointer"
                  >
                    <div className="flex items-center gap-4">
                      <div className="text-xs font-medium text-slate-400 w-16 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {post.time}
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-slate-900 group-hover:text-blue-600 transition-colors">{post.title}</h4>
                        <span className="text-xs text-slate-500">{post.type}</span>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      <span className={`text-xs px-2 py-1 rounded font-medium
                        ${post.status === 'Scheduled' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}
                      `}>
                        {post.status}
                      </span>
                      <button className="text-slate-300 hover:text-slate-600 p-1">
                        <MoreVertical className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-8 text-center">
                <p className="text-slate-400 text-sm mb-3">No posts scheduled for this day.</p>
                <Link to="/generate" className="text-blue-600 text-sm font-medium hover:underline">Schedule one now</Link>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};