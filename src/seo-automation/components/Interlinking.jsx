import { useState } from 'react';
import { Link as LinkIcon, Search, CheckCircle2, ExternalLink, AlertCircle } from 'lucide-react';
import { apiService } from '../services';

function Interlinking() {
  const [url, setUrl] = useState('');
  const [suggestions, setSuggestions] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState(null);

  const handleAnalyze = async () => {
    if (!url.trim()) return;
    
    setIsAnalyzing(true);
    setError(null);
    
    try {
      const opportunities = await apiService.findInterlinkingOpportunities(url);
      setSuggestions({
        analyzedUrl: url,
        analyzedAt: new Date().toLocaleString(),
        opportunities: opportunities || [],
        existingLinks: [], // Would be populated from site crawl
      });
    } catch (err) {
      console.error('Interlinking analysis error:', err);
      setError(err.message || 'Failed to find interlinking opportunities.');
    } finally {
      setIsAnalyzing(false);
    }
  };
          {
            id: 1,
            targetPage: '/blog/seo-automation-guide',
            targetTitle: 'Complete SEO Automation Guide',
            anchorText: 'SEO automation',
            context: 'Learn more about SEO automation tools and workflows.',
            relevance: 95,
            linkType: 'Internal',
          },
          {
            id: 2,
            targetPage: '/blog/keyword-research',
            targetTitle: 'Keyword Research Best Practices',
            anchorText: 'keyword research',
            context: 'Discover effective keyword research strategies.',
            relevance: 88,
            linkType: 'Internal',
          },
          {
            id: 3,
            targetPage: '/blog/content-optimization',
            targetTitle: 'Content Optimization Tips',
            anchorText: 'content optimization',
            context: 'Optimize your content for better search rankings.',
            relevance: 82,
            linkType: 'Internal',
          },
          {
            id: 4,
            targetPage: '/tools/seo-checker',
            targetTitle: 'Free SEO Checker Tool',
            anchorText: 'SEO checker',
            context: 'Use our free SEO checker to analyze your website.',
            relevance: 75,
            linkType: 'Internal',
          },
        ],
        existingLinks: [
          {
            id: 1,
            targetPage: '/blog/seo-basics',
            anchorText: 'SEO basics',
            status: 'active',
          },
          {
            id: 2,
            targetPage: '/blog/on-page-seo',
            anchorText: 'on-page SEO',
            status: 'active',
          },
        ],
      };
      
      setSuggestions(interlinkingSuggestions);
      setIsAnalyzing(false);
    }, 2000);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Interlinking Suggestions</h2>
        <p className="text-gray-600">Find internal linking opportunities automatically</p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-2">
          <AlertCircle className="w-5 h-5 text-red-600 mt-0.5" />
          <div className="flex-1">
            <p className="text-sm text-red-800 font-medium">Error</p>
            <p className="text-sm text-red-600">{error}</p>
          </div>
        </div>
      )}

      {/* Input Form */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Page URL *
          </label>
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://yoursite.com/blog/article-title"
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <button
          onClick={handleAnalyze}
          disabled={!url.trim() || isAnalyzing}
          className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition flex items-center justify-center gap-2"
        >
          <Search className="w-5 h-5" />
          {isAnalyzing ? 'Analyzing Page...' : 'Find Interlinking Opportunities'}
        </button>
      </div>

      {/* Results */}
      {suggestions && (
        <div className="space-y-6">
          {/* Summary */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Interlinking Analysis</h3>
                <p className="text-sm text-gray-600">Analyzed: {suggestions.analyzedUrl}</p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-blue-600">{suggestions.opportunities.length}</p>
                <p className="text-sm text-gray-600">Opportunities Found</p>
              </div>
            </div>
          </div>

          {/* Existing Links */}
          {suggestions.existingLinks && suggestions.existingLinks.length > 0 && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Existing Internal Links</h3>
              <div className="space-y-2">
                {suggestions.existingLinks.map((link) => (
                  <div key={link.id} className="flex items-center gap-3 p-3 bg-green-50 rounded-lg border border-green-200">
                    <CheckCircle2 className="w-5 h-5 text-green-600" />
                    <div className="flex-1">
                      <p className="font-medium text-gray-900">{link.targetPage}</p>
                      <p className="text-sm text-gray-600">Anchor: "{link.anchorText}"</p>
                    </div>
                    <span className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded">Active</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Opportunities */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Interlinking Opportunities</h3>
            <div className="space-y-4">
              {suggestions.opportunities.map((opportunity) => (
                <div key={opportunity.id} className="p-4 border-2 border-dashed border-blue-200 rounded-lg hover:border-blue-400 transition">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <LinkIcon className="w-5 h-5 text-blue-600" />
                        <a href={opportunity.targetPage} target="_blank" rel="noopener noreferrer" className="font-semibold text-blue-600 hover:underline flex items-center gap-1">
                          {opportunity.targetTitle}
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      </div>
                      <p className="text-sm text-gray-600 mb-2">{opportunity.targetPage}</p>
                      <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                        <p className="text-sm text-gray-700">
                          <span className="font-medium">Suggested anchor:</span> "{opportunity.anchorText}"
                        </p>
                        <p className="text-sm text-gray-600 mt-1 italic">"{opportunity.context}"</p>
                      </div>
                    </div>
                    <div className="ml-4 text-right">
                      <div className="px-3 py-1 bg-blue-100 text-blue-700 rounded-lg text-sm font-medium mb-2">
                        {opportunity.relevance}% Match
                      </div>
                      <span className="px-2 py-1 bg-purple-100 text-purple-700 text-xs rounded">
                        {opportunity.linkType}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-3 border-t border-gray-200">
                    <button className="px-3 py-1 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition">
                      Add Link
                    </button>
                    <button className="px-3 py-1 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 transition">
                      Dismiss
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Interlinking;