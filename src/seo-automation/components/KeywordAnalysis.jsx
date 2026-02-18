import { useState } from 'react';
import { Search, Upload, Download, TrendingUp, BarChart3, AlertCircle } from 'lucide-react';
import { apiService } from '../services';

function KeywordAnalysis() {
  const [keywords, setKeywords] = useState('');
  const [results, setResults] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState(null);
  const [database, setDatabase] = useState('us');

  const handleAnalyze = async () => {
    if (!keywords.trim()) return;
    
    setIsAnalyzing(true);
    setError(null);
    
    try {
      const keywordList = keywords.split('\n').filter(k => k.trim());
      const analysisResult = await apiService.analyzeKeywords(keywordList, { database });
      
      // Format results for display
      const formatted = analysisResult.keywords.map((kw, index) => ({
        id: index + 1,
        keyword: kw.keyword,
        searchVolume: kw.searchVolume || 0,
        cpc: typeof kw.cpc === 'number' ? kw.cpc.toFixed(2) : kw.cpc || '0.00',
        difficulty: kw.difficulty || 0,
        competition: kw.competition || 'Unknown',
        trend: kw.trend || 'Stable',
        intent: kw.intent || 'Informational',
      }));
      
      setResults(formatted);
    } catch (err) {
      console.error('Keyword analysis error:', err);
      setError(err.message || 'Failed to analyze keywords. Please check your API keys in Settings.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleExportCSV = () => {
    if (!results || results.length === 0) return;
    
    const headers = ['Keyword', 'Search Volume', 'CPC', 'Difficulty', 'Competition', 'Intent', 'Trend'];
    const rows = results.map(r => [
      r.keyword,
      r.searchVolume,
      r.cpc,
      r.difficulty,
      r.competition,
      r.intent,
      r.trend,
    ]);
    
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `keyword-analysis-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setKeywords(event.target.result);
      };
      reader.readAsText(file);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Keyword Analysis</h2>
          <p className="text-gray-600">Bulk keyword research and analysis</p>
        </div>
        <div className="flex items-center gap-2">
          <label className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 cursor-pointer transition flex items-center gap-2">
            <Upload className="w-4 h-4" />
            Upload CSV
            <input type="file" className="hidden" onChange={handleFileUpload} accept=".csv,.txt" />
          </label>
        </div>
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

      {/* Input */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <label className="block text-sm font-medium text-gray-700">
              Keywords (one per line)
            </label>
            <select
              value={database}
              onChange={(e) => setDatabase(e.target.value)}
              className="px-3 py-1 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="us">United States</option>
              <option value="uk">United Kingdom</option>
              <option value="ca">Canada</option>
              <option value="au">Australia</option>
              <option value="de">Germany</option>
              <option value="fr">France</option>
            </select>
          </div>
          <textarea
            value={keywords}
            onChange={(e) => setKeywords(e.target.value)}
            placeholder="Enter keywords, one per line&#10;e.g.,&#10;SEO automation&#10;keyword research tools&#10;content optimization"
            className="w-full h-48 p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
          />
          <p className="mt-2 text-sm text-gray-500">
            {keywords.split('\n').filter(k => k.trim()).length} keywords entered
          </p>
        </div>
        <button
          onClick={handleAnalyze}
          disabled={!keywords.trim() || isAnalyzing}
          className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition flex items-center justify-center gap-2"
        >
          <Search className="w-5 h-5" />
          {isAnalyzing ? 'Analyzing Keywords...' : 'Analyze Keywords'}
        </button>
      </div>

      {/* Results */}
      {results && (
        <div className="space-y-6">
          {/* Summary Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-600">Total Keywords</span>
                <BarChart3 className="w-5 h-5 text-blue-600" />
              </div>
              <p className="text-2xl font-bold text-gray-900">{results.length}</p>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-600">Avg. Search Volume</span>
                <TrendingUp className="w-5 h-5 text-green-600" />
              </div>
              <p className="text-2xl font-bold text-gray-900">
                {Math.round(results.reduce((sum, r) => sum + r.searchVolume, 0) / results.length).toLocaleString()}
              </p>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-600">Avg. CPC</span>
                <span className="text-sm text-gray-600">$</span>
              </div>
              <p className="text-2xl font-bold text-gray-900">
                ${(results.reduce((sum, r) => sum + parseFloat(r.cpc), 0) / results.length).toFixed(2)}
              </p>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-600">Avg. Difficulty</span>
                <span className="text-sm text-gray-600">%</span>
              </div>
              <p className="text-2xl font-bold text-gray-900">
                {Math.round(results.reduce((sum, r) => sum + r.difficulty, 0) / results.length)}%
              </p>
            </div>
          </div>

          {/* Results Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">Analysis Results</h3>
              <button
                onClick={handleExportCSV}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                Export to CSV
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Keyword</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Search Volume</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">CPC</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Difficulty</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Competition</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Intent</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Trend</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {results.map((result) => (
                    <tr key={result.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">{result.keyword}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{result.searchVolume.toLocaleString()}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">${result.cpc}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="w-16 bg-gray-200 rounded-full h-2 mr-2">
                            <div 
                              className={`h-2 rounded-full ${
                                result.difficulty < 30 ? 'bg-green-500' :
                                result.difficulty < 70 ? 'bg-yellow-500' : 'bg-red-500'
                              }`}
                              style={{ width: `${result.difficulty}%` }}
                            />
                          </div>
                          <span className="text-sm text-gray-900">{result.difficulty}%</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 text-xs rounded-full ${
                          result.competition === 'Low' ? 'bg-green-100 text-green-700' :
                          result.competition === 'Medium' ? 'bg-yellow-100 text-yellow-700' :
                          'bg-red-100 text-red-700'
                        }`}>
                          {result.competition}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm text-gray-900">{result.intent}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className={`flex items-center gap-1 ${
                          result.trend === 'Up' ? 'text-green-600' :
                          result.trend === 'Down' ? 'text-red-600' : 'text-gray-600'
                        }`}>
                          <TrendingUp className={`w-4 h-4 ${result.trend === 'Down' ? 'rotate-180' : ''}`} />
                          <span className="text-sm">{result.trend}</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default KeywordAnalysis;