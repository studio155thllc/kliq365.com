import { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  FileText, 
  Search, 
  Clock, 
  CheckCircle2,
  AlertCircle,
  Zap
} from 'lucide-react';

function Dashboard() {
  const [stats, setStats] = useState({
    workflowsRun: 0,
    contentOptimized: 0,
    keywordsAnalyzed: 0,
    timeSaved: 0,
  });

  const [recentActivity, setRecentActivity] = useState([]);

  useEffect(() => {
    // Simulate loading stats
    setStats({
      workflowsRun: 1247,
      contentOptimized: 342,
      keywordsAnalyzed: 1856,
      timeSaved: 156, // hours
    });

    setRecentActivity([
      { id: 1, type: 'workflow', action: 'Content brief generated', time: '2 min ago', status: 'success' },
      { id: 2, type: 'analysis', action: 'Keyword analysis completed', time: '15 min ago', status: 'success' },
      { id: 3, type: 'editor', action: 'Copy edited and optimized', time: '1 hour ago', status: 'success' },
      { id: 4, type: 'scraper', action: 'SERP data scraped for 50 keywords', time: '2 hours ago', status: 'success' },
      { id: 5, type: 'decay', action: 'Content decay detected on 3 pages', time: '3 hours ago', status: 'warning' },
    ]);
  }, []);

  const statCards = [
    {
      title: 'Workflows Run',
      value: stats.workflowsRun.toLocaleString(),
      icon: Zap,
      color: 'blue',
      change: '+12%',
    },
    {
      title: 'Content Optimized',
      value: stats.contentOptimized.toLocaleString(),
      icon: FileText,
      color: 'green',
      change: '+8%',
    },
    {
      title: 'Keywords Analyzed',
      value: stats.keywordsAnalyzed.toLocaleString(),
      icon: Search,
      color: 'purple',
      change: '+23%',
    },
    {
      title: 'Time Saved (hours)',
      value: stats.timeSaved.toLocaleString(),
      icon: Clock,
      color: 'orange',
      change: '+156h',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Dashboard</h2>
        <p className="text-gray-600">Overview of your SEO automation performance</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, index) => {
          const Icon = stat.icon;
          const colorClasses = {
            blue: 'bg-blue-50 text-blue-600',
            green: 'bg-green-50 text-green-600',
            purple: 'bg-purple-50 text-purple-600',
            orange: 'bg-orange-50 text-orange-600',
          };
          
          return (
            <div key={index} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <div className={`p-3 rounded-lg ${colorClasses[stat.color]}`}>
                  <Icon className="w-6 h-6" />
                </div>
                <span className="text-sm font-medium text-green-600">{stat.change}</span>
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-1">{stat.value}</h3>
              <p className="text-sm text-gray-600">{stat.title}</p>
            </div>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button className="p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition text-left">
            <FileText className="w-6 h-6 text-gray-400 mb-2" />
            <h4 className="font-medium text-gray-900">Create Content Brief</h4>
            <p className="text-sm text-gray-500">Generate AI-powered content outlines</p>
          </button>
          <button className="p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-green-500 hover:bg-green-50 transition text-left">
            <Search className="w-6 h-6 text-gray-400 mb-2" />
            <h4 className="font-medium text-gray-900">Analyze Keywords</h4>
            <p className="text-sm text-gray-500">Bulk keyword research and analysis</p>
          </button>
          <button className="p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-purple-500 hover:bg-purple-50 transition text-left">
            <Zap className="w-6 h-6 text-gray-400 mb-2" />
            <h4 className="font-medium text-gray-900">Build Workflow</h4>
            <p className="text-sm text-gray-500">Create custom automation workflows</p>
          </button>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity</h3>
        <div className="space-y-3">
          {recentActivity.map((activity) => (
            <div key={activity.id} className="flex items-center gap-4 p-3 rounded-lg hover:bg-gray-50 transition">
              <div className={`p-2 rounded-lg ${
                activity.status === 'success' 
                  ? 'bg-green-100 text-green-600' 
                  : 'bg-yellow-100 text-yellow-600'
              }`}>
                {activity.status === 'success' ? (
                  <CheckCircle2 className="w-5 h-5" />
                ) : (
                  <AlertCircle className="w-5 h-5" />
                )}
              </div>
              <div className="flex-1">
                <p className="font-medium text-gray-900">{activity.action}</p>
                <p className="text-sm text-gray-500">{activity.time}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default Dashboard;