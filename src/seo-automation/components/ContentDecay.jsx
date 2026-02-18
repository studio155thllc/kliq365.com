import { useState, useEffect } from 'react';
import { TrendingDown, AlertTriangle, RefreshCw, Download, AlertCircle } from 'lucide-react';
import { apiService, databaseService } from '../services';

function ContentDecay() {
  const [decayData, setDecayData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [siteUrl, setSiteUrl] = useState('');

  useEffect(() => {
    loadDecayData();
  }, []);

  const loadDecayData = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const data = await apiService.detectContentDecay({
        siteUrl: siteUrl || undefined,
        daysBack: 90,
      });
      
      // Enhance with suggestions if needed
      const enhancedPages = data.pages.map(page => ({
        ...page,
        suggestions: generateSuggestions(page),
      }));
      
      setDecayData({
        ...data,
        pages: enhancedPages,
      });
    } catch (err) {
      console.error('Content decay detection error:', err);
      setError(err.message || 'Failed to detect content decay. Please check your Google Search Console setup.');
      
      // Try to load from database as fallback
      try {
        const cached = await databaseService.getContentDecayData();
        if (cached && cached.length > 0) {
          setDecayData({
            totalPages: 1250,
            decayingPages: cached.length,
            criticalPages: cached.filter(p => p.status === 'critical').length,
            pages: cached.map(p => ({
              ...p,
              suggestions: generateSuggestions(p),
            })),
            lastUpdated: new Date().toLocaleString(),
          });
        }
      } catch (dbErr) {
        console.error('Database error:', dbErr);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const generateSuggestions = (page) => {
    const suggestions = [];
    if (page.trafficChange < -30) {
      suggestions.push('Update statistics and data');
      suggestions.push('Refresh examples and case studies');
      suggestions.push('Add recent trends and updates');
    }
    if (page.rankingChange < -5) {
      suggestions.push('Improve content depth');
      suggestions.push('Add more relevant keywords');
      suggestions.push('Update internal linking');
    }
    return suggestions.length > 0 ? suggestions : ['Review and update content'];
  };

  const handleRefresh = () => {
    loadDecayData();
  };
          {
            id: 1,
            url: '/blog/seo-automation-guide-2024',
            title: 'SEO Automation Guide 2024',
            trafficChange: -45,
            rankingChange: -8,
            lastUpdated: '2023-06-15',
            status: 'critical',
            suggestions: ['Update statistics', 'Add 2025 trends', 'Refresh examples'],
          },
          {
            id: 2,
            url: '/blog/keyword-research-tools',
            title: 'Best Keyword Research Tools',
            trafficChange: -32,
            rankingChange: -5,
            lastUpdated: '2023-08-20',
            status: 'warning',
            suggestions: ['Add new tools', 'Update pricing', 'Refresh screenshots'],
          },
          {
            id: 3,
            url: '/blog/content-marketing-strategy',
            title: 'Content Marketing Strategy Guide',
            trafficChange: -28,
            rankingChange: -4,
            lastUpdated: '2023-05-10',
            status: 'warning',
            suggestions: ['Update case studies', 'Add recent examples', 'Refresh data'],
          },
          {
            id: 4,
            url: '/blog/technical-seo-checklist',
            title: 'Technical SEO Checklist',
            trafficChange: -38,
            rankingChange: -6,
            lastUpdated: '2023-07-05',
            status: 'critical',
            suggestions: ['Update checklist items', 'Add new best practices', 'Refresh guidelines'],
          },
          {
            id: 5,
            url: '/blog/backlink-building-strategies',
            title: 'Backlink Building Strategies',
            trafficChange: -25,
            rankingChange: -3,
            lastUpdated: '2023-09-12',
            status: 'warning',
            suggestions: ['Update strategies', 'Add recent case studies', 'Refresh examples'],
          },
        ],
      });
      setIsLoading(false);
    }, 1500);
  }, []);

  const handleRefresh = () => {
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
    }, 1500);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <RefreshCw className="w-8 h-8 text-blue-600 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Analyzing content decay...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Content Decay Detection</h2>
          <p className="text-gray-600">Identify pages losing traffic and rankings</p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={siteUrl}
            onChange={(e) => setSiteUrl(e.target.value)}
            placeholder="Site URL (optional)"
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
          />
          <button
            onClick={handleRefresh}
            disabled={isLoading}
            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition flex items-center gap-2 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            onClick={() => {
              if (decayData) {
                const dataStr = JSON.stringify(decayData, null, 2);
                const blob = new Blob([dataStr], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `content-decay-report-${new Date().toISOString().split('T')[0]}.json`;
                a.click();
              }
            }}
            disabled={!decayData}
            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition flex items-center gap-2 disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            Export Report
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 flex items-start gap-2">
          <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5" />
          <div className="flex-1">
            <p className="text-sm text-yellow-800 font-medium">Warning</p>
            <p className="text-sm text-yellow-600">{error}</p>
            <p className="text-xs text-yellow-600 mt-1">Showing cached data if available.</p>
          </div>
        </div>
      )}

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-600">Total Pages</span>
            <TrendingDown className="w-5 h-5 text-gray-400" />
          </div>
          <p className="text-2xl font-bold text-gray-900">{decayData.totalPages.toLocaleString()}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-red-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-600">Decaying Pages</span>
            <TrendingDown className="w-5 h-5 text-red-600" />
          </div>
          <p className="text-2xl font-bold text-red-600">{decayData.decayingPages}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-orange-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-600">Critical Pages</span>
            <AlertTriangle className="w-5 h-5 text-orange-600" />
          </div>
          <p className="text-2xl font-bold text-orange-600">{decayData.criticalPages}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-600">Last Updated</span>
          </div>
          <p className="text-sm font-semibold text-gray-900">{decayData.lastUpdated}</p>
        </div>
      </div>

      {/* Decaying Pages List */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Pages Requiring Attention</h3>
        </div>
        <div className="divide-y divide-gray-200">
          {decayData.pages.map((page) => (
            <div key={page.id} className="p-6 hover:bg-gray-50 transition">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <span className={`px-2 py-1 text-xs font-medium rounded ${
                      page.status === 'critical' 
                        ? 'bg-red-100 text-red-700' 
                        : 'bg-yellow-100 text-yellow-700'
                    }`}>
                      {page.status === 'critical' ? 'Critical' : 'Warning'}
                    </span>
                    <h4 className="font-semibold text-gray-900">{page.title}</h4>
                  </div>
                  <p className="text-sm text-gray-600 mb-2">{page.url}</p>
                  <p className="text-xs text-gray-500">Last updated: {page.lastUpdated}</p>
                </div>
                <div className="text-right ml-4">
                  <div className="mb-2">
                    <p className="text-sm text-gray-600">Traffic Change</p>
                    <p className={`text-lg font-bold ${
                      page.trafficChange < 0 ? 'text-red-600' : 'text-green-600'
                    }`}>
                      {page.trafficChange > 0 ? '+' : ''}{page.trafficChange}%
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Ranking Change</p>
                    <p className={`text-lg font-bold ${
                      page.rankingChange < 0 ? 'text-red-600' : 'text-green-600'
                    }`}>
                      {page.rankingChange > 0 ? '+' : ''}{page.rankingChange}
                    </p>
                  </div>
                </div>
              </div>
              
              {/* Suggestions */}
              <div className="mt-4 pt-4 border-t border-gray-200">
                <p className="text-sm font-medium text-gray-700 mb-2">Update Suggestions:</p>
                <div className="flex flex-wrap gap-2">
                  {page.suggestions.map((suggestion, index) => (
                    <span key={index} className="px-3 py-1 bg-blue-50 text-blue-700 text-sm rounded-lg">
                      {suggestion}
                    </span>
                  ))}
                </div>
              </div>
              
              <div className="mt-4 flex items-center gap-2">
                <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition text-sm">
                  Update Page
                </button>
                <button className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition text-sm">
                  View Details
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default ContentDecay;