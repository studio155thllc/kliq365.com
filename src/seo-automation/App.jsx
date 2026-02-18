import { useState } from 'react';
import { 
  FileText, 
  Search, 
  Link as LinkIcon, 
  TrendingDown, 
  BarChart3, 
  Workflow,
  Settings,
  Zap
} from 'lucide-react';
import Dashboard from './components/Dashboard';
import WorkflowBuilder from './components/WorkflowBuilder';
import CopyEditor from './components/CopyEditor';
import ContentBrief from './components/ContentBrief';
import KeywordAnalysis from './components/KeywordAnalysis';
import SERPScraper from './components/SERPScraper';
import Interlinking from './components/Interlinking';
import ContentDecay from './components/ContentDecay';
import ClientReporting from './components/ClientReporting';
import SettingsPanel from './components/SettingsPanel';

const menuItems = [
  { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
  { id: 'workflows', label: 'Workflows', icon: Workflow },
  { id: 'copy-editor', label: 'Copy Editor', icon: FileText },
  { id: 'content-brief', label: 'Content Brief', icon: FileText },
  { id: 'keyword-analysis', label: 'Keyword Analysis', icon: Search },
  { id: 'serp-scraper', label: 'SERP Scraper', icon: Search },
  { id: 'interlinking', label: 'Interlinking', icon: LinkIcon },
  { id: 'content-decay', label: 'Content Decay', icon: TrendingDown },
  { id: 'reporting', label: 'Client Reporting', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

function SEOAutomationApp() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard />;
      case 'workflows':
        return <WorkflowBuilder />;
      case 'copy-editor':
        return <CopyEditor />;
      case 'content-brief':
        return <ContentBrief />;
      case 'keyword-analysis':
        return <KeywordAnalysis />;
      case 'serp-scraper':
        return <SERPScraper />;
      case 'interlinking':
        return <Interlinking />;
      case 'content-decay':
        return <ContentDecay />;
      case 'reporting':
        return <ClientReporting />;
      case 'settings':
        return <SettingsPanel />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-2 rounded-lg">
              <Zap className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">SEO Automation</h1>
              <p className="text-sm text-gray-500">AI-Powered SEO Workflow Automation</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="px-4 py-2 bg-green-100 text-green-700 rounded-lg text-sm font-medium">
              Active Automations: 12
            </div>
            <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition">
              New Workflow
            </button>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <aside className={`bg-white border-r border-gray-200 transition-all duration-300 ${
          sidebarOpen ? 'w-64' : 'w-20'
        }`}>
          <nav className="p-4 space-y-2">
            {menuItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
                    activeTab === item.id
                      ? 'bg-blue-50 text-blue-700 font-medium'
                      : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  {sidebarOpen && <span>{item.label}</span>}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-6">
          {renderContent()}
        </main>
      </div>
    </div>
  );
}

export default SEOAutomationApp;