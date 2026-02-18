import { useState, useEffect } from 'react';
import { FileText, Download, Calendar, TrendingUp, Eye, MousePointerClick, AlertCircle, Plus } from 'lucide-react';
import { apiService, databaseService } from '../services';

function ClientReporting() {
  const [selectedClient, setSelectedClient] = useState('');
  const [dateRange, setDateRange] = useState('last-30-days');
  const [report, setReport] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState(null);
  const [clients, setClients] = useState([]);
  const [showAddClient, setShowAddClient] = useState(false);
  const [newClient, setNewClient] = useState({ name: '', website: '', email: '' });

  useEffect(() => {
    loadClients();
  }, []);

  const loadClients = async () => {
    try {
      const clientList = await databaseService.getClients();
      if (clientList.length === 0) {
        // Add default clients if none exist
        const defaults = [
          { name: 'Acme Corp', website: 'acmecorp.com', email: 'contact@acmecorp.com' },
          { name: 'TechStart Inc', website: 'techstart.io', email: 'hello@techstart.io' },
          { name: 'Digital Agency', website: 'digitalagency.com', email: 'info@digitalagency.com' },
        ];
        for (const client of defaults) {
          await databaseService.saveClient(client);
        }
        setClients(await databaseService.getClients());
      } else {
        setClients(clientList);
      }
    } catch (err) {
      console.error('Error loading clients:', err);
      setClients([]);
    }
  };

  const handleAddClient = async () => {
    if (!newClient.name || !newClient.website) return;
    
    try {
      await databaseService.saveClient(newClient);
      await loadClients();
      setNewClient({ name: '', website: '', email: '' });
      setShowAddClient(false);
    } catch (err) {
      console.error('Error adding client:', err);
    }
  };

  const handleGenerateReport = async () => {
    if (!selectedClient) return;
    
    setIsGenerating(true);
    setError(null);
    
    try {
      const generatedReport = await apiService.generateClientReport(selectedClient, dateRange);
      setReport(generatedReport);
    } catch (err) {
      console.error('Report generation error:', err);
      setError(err.message || 'Failed to generate report. Please check your API integrations.');
    } finally {
      setIsGenerating(false);
    }
  };
        client: clients.find(c => c.id === selectedClient),
        dateRange,
        generatedAt: new Date().toLocaleString(),
        overview: {
          totalTraffic: 45230,
          trafficChange: 12.5,
          totalKeywords: 1250,
          keywordsChange: 8.3,
          avgPosition: 15.2,
          positionChange: -2.1,
          totalClicks: 3420,
          clicksChange: 15.8,
          totalImpressions: 125000,
          impressionsChange: 10.2,
        },
        topKeywords: [
          { keyword: 'seo automation', position: 3, clicks: 450, impressions: 12000, ctr: 3.75 },
          { keyword: 'keyword research', position: 5, clicks: 320, impressions: 8500, ctr: 3.76 },
          { keyword: 'content optimization', position: 7, clicks: 280, impressions: 7200, ctr: 3.89 },
          { keyword: 'technical seo', position: 12, clicks: 210, impressions: 5600, ctr: 3.75 },
          { keyword: 'link building', position: 9, clicks: 190, impressions: 4800, ctr: 3.96 },
        ],
        topPages: [
          { page: '/blog/seo-guide', traffic: 5200, change: 15.2, keywords: 45 },
          { page: '/blog/keyword-research', traffic: 3800, change: 8.5, keywords: 32 },
          { page: '/tools/seo-checker', traffic: 2900, change: 22.1, keywords: 28 },
          { page: '/blog/content-strategy', traffic: 2100, change: -5.3, keywords: 19 },
          { page: '/resources/seo-templates', traffic: 1800, change: 12.7, keywords: 15 },
        ],
        recommendations: [
          'Update 5 pages with declining traffic',
          'Target 12 new high-value keywords',
          'Improve internal linking structure',
          'Optimize 8 pages for featured snippets',
        ],
      };
      
      setReport(generatedReport);
      setIsGenerating(false);
    }, 2000);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Client Reporting</h2>
          <p className="text-gray-600">Automated SEO performance reports for clients</p>
        </div>
        <button
          onClick={() => setShowAddClient(!showAddClient)}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Add Client
        </button>
      </div>

      {showAddClient && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Add New Client</h3>
          <div className="space-y-4">
            <input
              type="text"
              value={newClient.name}
              onChange={(e) => setNewClient({ ...newClient, name: e.target.value })}
              placeholder="Client Name *"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg"
            />
            <input
              type="text"
              value={newClient.website}
              onChange={(e) => setNewClient({ ...newClient, website: e.target.value })}
              placeholder="Website *"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg"
            />
            <input
              type="email"
              value={newClient.email}
              onChange={(e) => setNewClient({ ...newClient, email: e.target.value })}
              placeholder="Email (optional)"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg"
            />
            <div className="flex items-center gap-2">
              <button
                onClick={handleAddClient}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Add Client
              </button>
              <button
                onClick={() => {
                  setShowAddClient(false);
                  setNewClient({ name: '', website: '', email: '' });
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
            </div>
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

      {/* Report Generator */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Select Client *
            </label>
            <select
              value={selectedClient}
              onChange={(e) => setSelectedClient(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Choose a client...</option>
              {clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.name} ({client.website})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Date Range
            </label>
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="last-7-days">Last 7 days</option>
              <option value="last-30-days">Last 30 days</option>
              <option value="last-90-days">Last 90 days</option>
              <option value="last-year">Last year</option>
            </select>
          </div>
          <button
            onClick={handleGenerateReport}
            disabled={!selectedClient || isGenerating}
            className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition flex items-center justify-center gap-2"
          >
            <FileText className="w-5 h-5" />
            {isGenerating ? 'Generating Report...' : 'Generate Report'}
          </button>
        </div>
      </div>

      {/* Generated Report */}
      {report && (
        <div className="space-y-6">
          {/* Report Header */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-2xl font-bold text-gray-900">{report.client.name} SEO Report</h3>
                <p className="text-gray-600">{report.client.website} • {report.dateRange.replace('-', ' ')}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    if (report) {
                      const dataStr = JSON.stringify(report, null, 2);
                      const blob = new Blob([dataStr], { type: 'application/json' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `seo-report-${report.client?.name || 'client'}-${new Date().toISOString().split('T')[0]}.json`;
                      a.click();
                    }
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition flex items-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  Export JSON
                </button>
              </div>
            </div>
            <p className="text-sm text-gray-500">Generated: {report.generatedAt}</p>
          </div>

          {/* Overview Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-600">Total Traffic</span>
                <Eye className="w-5 h-5 text-blue-600" />
              </div>
              <p className="text-2xl font-bold text-gray-900">{report.overview.totalTraffic.toLocaleString()}</p>
              <p className={`text-sm mt-1 ${report.overview.trafficChange > 0 ? 'text-green-600' : 'text-red-600'}`}>
                {report.overview.trafficChange > 0 ? '+' : ''}{report.overview.trafficChange}%
              </p>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-600">Total Keywords</span>
                <TrendingUp className="w-5 h-5 text-green-600" />
              </div>
              <p className="text-2xl font-bold text-gray-900">{report.overview.totalKeywords.toLocaleString()}</p>
              <p className={`text-sm mt-1 ${report.overview.keywordsChange > 0 ? 'text-green-600' : 'text-red-600'}`}>
                {report.overview.keywordsChange > 0 ? '+' : ''}{report.overview.keywordsChange}%
              </p>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-600">Avg Position</span>
                <TrendingUp className="w-5 h-5 text-purple-600" />
              </div>
              <p className="text-2xl font-bold text-gray-900">{report.overview.avgPosition}</p>
              <p className={`text-sm mt-1 ${report.overview.positionChange > 0 ? 'text-green-600' : 'text-red-600'}`}>
                {report.overview.positionChange > 0 ? '+' : ''}{report.overview.positionChange}
              </p>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-gray-600">Total Clicks</span>
                <MousePointerClick className="w-5 h-5 text-orange-600" />
              </div>
              <p className="text-2xl font-bold text-gray-900">{report.overview.totalClicks.toLocaleString()}</p>
              <p className={`text-sm mt-1 ${report.overview.clicksChange > 0 ? 'text-green-600' : 'text-red-600'}`}>
                {report.overview.clicksChange > 0 ? '+' : ''}{report.overview.clicksChange}%
              </p>
            </div>
          </div>

          {/* Top Keywords */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Top Performing Keywords</h3>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Keyword</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Position</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Clicks</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Impressions</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">CTR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {report.topKeywords.map((kw, index) => (
                    <tr key={index} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium text-gray-900">{kw.keyword}</td>
                      <td className="px-4 py-3 text-gray-900">#{kw.position}</td>
                      <td className="px-4 py-3 text-gray-900">{kw.clicks.toLocaleString()}</td>
                      <td className="px-4 py-3 text-gray-900">{kw.impressions.toLocaleString()}</td>
                      <td className="px-4 py-3 text-gray-900">{kw.ctr}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Top Pages */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Top Performing Pages</h3>
            <div className="space-y-3">
              {report.topPages.map((page, index) => (
                <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200">
                  <div className="flex-1">
                    <p className="font-medium text-gray-900">{page.page}</p>
                    <p className="text-sm text-gray-600">{page.keywords} keywords ranking</p>
                  </div>
                  <div className="text-right mr-4">
                    <p className="font-semibold text-gray-900">{page.traffic.toLocaleString()} visits</p>
                    <p className={`text-sm ${page.change > 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {page.change > 0 ? '+' : ''}{page.change}%
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recommendations */}
          <div className="bg-white rounded-xl shadow-sm border border-blue-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Recommendations</h3>
            <div className="space-y-2">
              {report.recommendations.map((rec, index) => (
                <div key={index} className="flex items-start gap-3 p-3 bg-blue-50 rounded-lg">
                  <span className="px-2 py-1 bg-blue-600 text-white text-xs font-medium rounded">
                    {index + 1}
                  </span>
                  <p className="text-gray-900">{rec}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ClientReporting;