import { useState, useEffect } from 'react';
import { Sparkles, Download, Copy, CheckCircle2, AlertCircle, History } from 'lucide-react';
import { apiService, databaseService } from '../services';

function ContentBrief() {
  const [keyword, setKeyword] = useState('');
  const [targetAudience, setTargetAudience] = useState('');
  const [brief, setBrief] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState(null);
  const [savedBriefs, setSavedBriefs] = useState([]);
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    loadSavedBriefs();
  }, []);

  const loadSavedBriefs = async () => {
    try {
      const briefs = await databaseService.getContentBriefs();
      setSavedBriefs(briefs.slice(-10).reverse()); // Last 10 briefs
    } catch (err) {
      console.error('Error loading saved briefs:', err);
    }
  };

  const handleGenerate = async () => {
    if (!keyword.trim()) return;
    
    setIsGenerating(true);
    setError(null);
    
    try {
      const generatedBrief = await apiService.generateContentBrief(keyword, targetAudience);
      setBrief(generatedBrief);
      await loadSavedBriefs(); // Refresh list
    } catch (err) {
      console.error('Content brief generation error:', err);
      setError(err.message || 'Failed to generate content brief. Please check your API keys in Settings.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleLoadBrief = async (briefId) => {
    try {
      const savedBrief = await databaseService.get('contentBriefs', briefId);
      if (savedBrief && savedBrief.brief) {
        setBrief(savedBrief.brief);
        setKeyword(savedBrief.keyword || '');
        setTargetAudience(savedBrief.audience || '');
        setShowHistory(false);
      }
    } catch (err) {
      console.error('Error loading brief:', err);
    }
  };

  const handleExport = () => {
    if (!brief) return;
    const dataStr = JSON.stringify(brief, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `content-brief-${keyword.replace(/\s+/g, '-')}.json`;
    a.click();
  };

  const handleCopy = () => {
    if (!brief) return;
    const text = JSON.stringify(brief, null, 2);
    navigator.clipboard.writeText(text).then(() => {
      alert('Content brief copied to clipboard!');
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Content Brief Generator</h2>
          <p className="text-gray-600">Create AI-powered content outlines and briefs</p>
        </div>
        <button
          onClick={() => setShowHistory(!showHistory)}
          className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition flex items-center gap-2"
        >
          <History className="w-4 h-4" />
          {showHistory ? 'Hide' : 'Show'} History
        </button>
      </div>

      {/* History Panel */}
      {showHistory && savedBriefs.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Briefs</h3>
          <div className="space-y-2">
            {savedBriefs.map((saved) => (
              <button
                key={saved.id}
                onClick={() => handleLoadBrief(saved.id)}
                className="w-full text-left p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition"
              >
                <p className="font-medium text-gray-900">{saved.keyword}</p>
                <p className="text-sm text-gray-600">
                  {saved.audience && `Audience: ${saved.audience} • `}
                  {new Date(saved.createdAt).toLocaleDateString()}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}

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
              Target Keyword *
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
              Target Audience (Optional)
            </label>
            <input
              type="text"
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              placeholder="e.g., SEO professionals, content marketers"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <button
            onClick={handleGenerate}
            disabled={!keyword.trim() || isGenerating}
            className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition flex items-center justify-center gap-2"
          >
            <Sparkles className="w-5 h-5" />
            {isGenerating ? 'Generating Brief...' : 'Generate Content Brief'}
          </button>
        </div>
      </div>

      {/* Generated Brief */}
      {brief && (
        <div className="space-y-6">
          {/* Overview */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Content Overview</h3>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleCopy}
                  className="px-3 py-1 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-1"
                >
                  <Copy className="w-4 h-4" />
                  Copy
                </button>
                <button
                  onClick={handleExport}
                  className="px-3 py-1 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-1"
                >
                  <Download className="w-4 h-4" />
                  Export
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-blue-50 rounded-lg">
                <p className="text-sm text-gray-600 mb-1">Target Keyword</p>
                <p className="font-semibold text-gray-900">{brief.targetKeyword}</p>
              </div>
              <div className="p-4 bg-green-50 rounded-lg">
                <p className="text-sm text-gray-600 mb-1">Search Intent</p>
                <p className="font-semibold text-gray-900">{brief.searchIntent}</p>
              </div>
              <div className="p-4 bg-purple-50 rounded-lg">
                <p className="text-sm text-gray-600 mb-1">Recommended Word Count</p>
                <p className="font-semibold text-gray-900">{brief.wordCount}</p>
              </div>
            </div>
          </div>

          {/* Headings Structure */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Recommended Headings</h3>
            <div className="space-y-3">
              {brief.headings.map((heading, index) => (
                <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200">
                  <div className="flex items-center gap-3">
                    <span className={`px-2 py-1 text-xs font-medium rounded ${
                      heading.level === 'H1' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-700'
                    }`}>
                      {heading.level}
                    </span>
                    <span className="font-medium text-gray-900">{heading.title}</span>
                  </div>
                  <span className="text-sm text-gray-600">{heading.wordCount} words</span>
                </div>
              ))}
            </div>
          </div>

          {/* Keywords */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Keyword Recommendations</h3>
            <div className="space-y-3">
              {brief.keywords.map((kw, index) => (
                <div key={index} className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium text-gray-900">{kw.keyword}</span>
                    <span className="text-sm text-gray-600">Density: {kw.density}</span>
                  </div>
                  <p className="text-sm text-gray-600">Placement: {kw.position}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Questions */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Questions to Answer</h3>
            <div className="space-y-2">
              {brief.questions.map((question, index) => (
                <div key={index} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                  <CheckCircle2 className="w-5 h-5 text-green-600 mt-0.5" />
                  <p className="text-gray-900">{question}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Competitor Analysis */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Competitor Analysis</h3>
            <div className="space-y-3">
              {brief.competitorAnalysis.map((competitor, index) => (
                <div key={index} className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                  <div className="flex items-center justify-between mb-2">
                    <a href={`https://${competitor.url}`} target="_blank" rel="noopener noreferrer" className="font-medium text-blue-600 hover:underline">
                      {competitor.url}
                    </a>
                    <span className="text-sm text-gray-600">{competitor.wordCount} words</span>
                  </div>
                  <p className="text-sm text-gray-600">{competitor.title}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ContentBrief;