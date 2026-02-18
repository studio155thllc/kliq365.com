import { useState } from 'react';
import { Search, Globe, ExternalLink, Download, AlertCircle } from 'lucide-react';
import { apiService } from '../services';

function SERPScraper() {
  const [keyword, setKeyword] = useState('');
  const [location, setLocation] = useState('United States');
  const [results, setResults] = useState(null);
  const [isScraping, setIsScraping] = useState(false);
  const [error, setError] = useState(null);

  const handleScrape = async () => {
    if (!keyword.trim()) return;
    
    setIsScraping(true);
    setError(null);
    
    try {
      const serpResults = await apiService.scrapeSERP(keyword, location, { limit: 10 });
      setResults(serpResults);
    } catch (err) {
      console.error('SERP scraping error:', err);
      setError(err.message || 'Failed to scrape SERP. Please check your API keys in Settings.');
    } finally {
      setIsScraping(false);
    }
  };

  const handleExport = () => {
    if (!results) return;
    const dataStr = JSON.stringify(results, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `serp-data-${keyword.replace(/\s+/g, '-')}-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">SERP Scraper</h2>
        <p className="text-gray-600">Scrape and analyze search engine results pages</p>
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
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Keyword *
            </label>
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="e.g., SEO automation tools"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Location
            </label>
            <select
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option>United States</option>
              <option>United Kingdom</option>
              <option>Canada</option>
              <option>Australia</option>
              <option>Germany</option>
              <option>France</option>
            </select>
          </div>
          <button
            onClick={handleScrape}
            disabled={!keyword.trim() || isScraping}
            className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition flex items-center justify-center gap-2"
          >
            <Search className="w-5 h-5" />
            {isScraping ? 'Scraping SERP...' : 'Scrape SERP'}
          </button>
        </div>
      </div>

      {/* Results */}
      {results && (
        <div className="space-y-6">
          {/* Summary */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">SERP Analysis</h3>
                <p className="text-sm text-gray-600">Keyword: {results.keyword} • Location: {results.location}</p>
              </div>
              <button
                onClick={handleExport}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                Export Data
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-blue-50 rounded-lg">
                <p className="text-sm text-gray-600 mb-1">Total Results</p>
                <p className="text-2xl font-bold text-gray-900">{results.totalResults}</p>
              </div>
              <div className="p-4 bg-green-50 rounded-lg">
                <p className="text-sm text-gray-600 mb-1">Results Scraped</p>
                <p className="text-2xl font-bold text-gray-900">{results.organicResults.length}</p>
              </div>
              <div className="p-4 bg-purple-50 rounded-lg">
                <p className="text-sm text-gray-600 mb-1">Scraped At</p>
                <p className="text-sm font-semibold text-gray-900">{results.scrapedAt}</p>
              </div>
            </div>
          </div>

          {/* Featured Snippet */}
          {results.featuredSnippet && (
            <div className="bg-white rounded-xl shadow-sm border-2 border-yellow-200 p-6">
              <div className="flex items-center gap-2 mb-3">
                <span className="px-2 py-1 bg-yellow-100 text-yellow-700 text-xs font-medium rounded">Featured Snippet</span>
              </div>
              <h4 className="text-lg font-semibold text-gray-900 mb-2">{results.featuredSnippet.title}</h4>
              <p className="text-gray-700 mb-3">{results.featuredSnippet.content}</p>
              <a href={results.featuredSnippet.url} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 hover:underline flex items-center gap-1">
                {results.featuredSnippet.url}
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          )}

          {/* People Also Ask */}
          {results.peopleAlsoAsk && results.peopleAlsoAsk.length > 0 && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">People Also Ask</h3>
              <div className="space-y-2">
                {results.peopleAlsoAsk.map((question, index) => (
                  <div key={index} className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                    <p className="text-gray-900">{question}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Organic Results */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Organic Search Results</h3>
            <div className="space-y-4">
              {results.organicResults.map((result) => (
                <div key={result.position} className="p-4 border border-gray-200 rounded-lg hover:border-blue-300 transition">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-1">
                        <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs font-medium rounded">
                          #{result.position}
                        </span>
                        <a href={result.url} target="_blank" rel="noopener noreferrer" className="text-lg font-medium text-blue-600 hover:underline flex items-center gap-1">
                          {result.title}
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      </div>
                      <a href={result.url} target="_blank" rel="noopener noreferrer" className="text-sm text-green-700 mb-2 block">
                        {result.url}
                      </a>
                      <p className="text-gray-700 text-sm">{result.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 mt-3 pt-3 border-t border-gray-200">
                    <div className="text-xs text-gray-600">
                      <span className="font-medium">DA:</span> {result.domainAuthority}
                    </div>
                    <div className="text-xs text-gray-600">
                      <span className="font-medium">Backlinks:</span> {result.backlinks.toLocaleString()}
                    </div>
                    <div className="text-xs text-gray-600">
                      <span className="font-medium">Words:</span> {result.wordCount.toLocaleString()}
                    </div>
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

export default SERPScraper;