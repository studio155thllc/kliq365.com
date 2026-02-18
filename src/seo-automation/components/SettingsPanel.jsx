import { useState, useEffect } from 'react';
import { Key, Link as LinkIcon, Save, CheckCircle2, AlertCircle } from 'lucide-react';
import { configManager } from '../services';

function SettingsPanel() {
  const [settings, setSettings] = useState({
    openaiApiKey: '',
    anthropicApiKey: '',
    semrushApiKey: '',
    googleSearchConsole: {
      enabled: false,
      email: '',
      accessToken: '',
      siteUrl: '',
    },
    googleAnalytics: {
      enabled: false,
      propertyId: '',
      accessToken: '',
    },
    notifications: {
      email: true,
      slack: false,
      webhook: false,
    },
  });

  const [saved, setSaved] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = () => {
    try {
      const config = configManager.getConfig();
      setSettings({
        openaiApiKey: config.openaiApiKey || '',
        anthropicApiKey: config.anthropicApiKey || '',
        semrushApiKey: config.semrushApiKey || '',
        googleSearchConsole: config.googleSearchConsole || {
          enabled: false,
          email: '',
          accessToken: '',
          siteUrl: '',
        },
        googleAnalytics: config.googleAnalytics || {
          enabled: false,
          propertyId: '',
          accessToken: '',
        },
        notifications: config.notifications || {
          email: true,
          slack: false,
          webhook: false,
        },
      });
    } catch (err) {
      console.error('Error loading settings:', err);
      setError('Failed to load settings');
    }
  };

  const handleSave = () => {
    try {
      const success = configManager.saveConfig(settings);
      if (success) {
        setSaved(true);
        setError(null);
        setTimeout(() => setSaved(false), 3000);
      } else {
        setError('Failed to save settings');
      }
    } catch (err) {
      console.error('Error saving settings:', err);
      setError('Failed to save settings: ' + err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Settings</h2>
        <p className="text-gray-600">Configure API keys and integrations</p>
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

      {/* API Keys */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Key className="w-5 h-5" />
          API Keys
        </h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              OpenAI API Key
            </label>
            <input
              type="password"
              value={settings.openaiApiKey}
              onChange={(e) => setSettings({ ...settings, openaiApiKey: e.target.value })}
              placeholder="sk-..."
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <p className="mt-1 text-xs text-gray-500">Used for ChatGPT-powered automations</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Anthropic API Key (Claude)
            </label>
            <input
              type="password"
              value={settings.anthropicApiKey}
              onChange={(e) => setSettings({ ...settings, anthropicApiKey: e.target.value })}
              placeholder="sk-ant-..."
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <p className="mt-1 text-xs text-gray-500">Used for Claude-powered automations</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Semrush API Key
            </label>
            <input
              type="password"
              value={settings.semrushApiKey}
              onChange={(e) => setSettings({ ...settings, semrushApiKey: e.target.value })}
              placeholder="Enter your Semrush API key"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <p className="mt-1 text-xs text-gray-500">Used for keyword analysis and SERP data</p>
          </div>
        </div>
      </div>

      {/* Integrations */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <LinkIcon className="w-5 h-5" />
          Integrations
        </h3>
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
            <div>
              <h4 className="font-medium text-gray-900">Google Search Console</h4>
              <p className="text-sm text-gray-600">Connect to pull search performance data</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={settings.googleSearchConsole.enabled}
                onChange={(e) => setSettings({
                  ...settings,
                  googleSearchConsole: { ...settings.googleSearchConsole, enabled: e.target.checked }
                })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>
          {settings.googleSearchConsole.enabled && (
            <div className="ml-4 pl-4 border-l-2 border-blue-200 space-y-3">
              <input
                type="email"
                value={settings.googleSearchConsole.email}
                onChange={(e) => setSettings({
                  ...settings,
                  googleSearchConsole: { ...settings.googleSearchConsole, email: e.target.value }
                })}
                placeholder="GSC account email"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <input
                type="text"
                value={settings.googleSearchConsole.siteUrl || ''}
                onChange={(e) => setSettings({
                  ...settings,
                  googleSearchConsole: { ...settings.googleSearchConsole, siteUrl: e.target.value }
                })}
                placeholder="Site URL (e.g., https://yoursite.com)"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          )}
          
          <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
            <div>
              <h4 className="font-medium text-gray-900">Google Analytics</h4>
              <p className="text-sm text-gray-600">Connect to pull traffic and engagement data</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={settings.googleAnalytics.enabled}
                onChange={(e) => setSettings({
                  ...settings,
                  googleAnalytics: { ...settings.googleAnalytics, enabled: e.target.checked }
                })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>
          {settings.googleAnalytics.enabled && (
            <div className="ml-4 pl-4 border-l-2 border-blue-200">
              <input
                type="text"
                value={settings.googleAnalytics.propertyId}
                onChange={(e) => setSettings({
                  ...settings,
                  googleAnalytics: { ...settings.googleAnalytics, propertyId: e.target.value }
                })}
                placeholder="GA4 Property ID"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          )}
        </div>
      </div>

      {/* Notifications */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Notifications</h3>
        <div className="space-y-3">
          <label className="flex items-center justify-between p-3 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50">
            <span className="text-gray-900">Email Notifications</span>
            <input
              type="checkbox"
              checked={settings.notifications.email}
              onChange={(e) => setSettings({
                ...settings,
                notifications: { ...settings.notifications, email: e.target.checked }
              })}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
          </label>
          <label className="flex items-center justify-between p-3 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50">
            <span className="text-gray-900">Slack Notifications</span>
            <input
              type="checkbox"
              checked={settings.notifications.slack}
              onChange={(e) => setSettings({
                ...settings,
                notifications: { ...settings.notifications, slack: e.target.checked }
              })}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
          </label>
          <label className="flex items-center justify-between p-3 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50">
            <span className="text-gray-900">Webhook Notifications</span>
            <input
              type="checkbox"
              checked={settings.notifications.webhook}
              onChange={(e) => setSettings({
                ...settings,
                notifications: { ...settings.notifications, webhook: e.target.checked }
              })}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
          </label>
        </div>
      </div>

      {/* Save Button */}
      <div className="flex justify-end">
        <button
          onClick={handleSave}
          className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition flex items-center gap-2"
        >
          {saved ? (
            <>
              <CheckCircle2 className="w-5 h-5" />
              Saved!
            </>
          ) : (
            <>
              <Save className="w-5 h-5" />
              Save Settings
            </>
          )}
        </button>
      </div>
    </div>
  );
}

export default SettingsPanel;