// API Configuration Manager
// Stores and retrieves API keys securely

class ConfigManager {
  constructor() {
    this.storageKey = 'seo-automation-config';
  }

  // Get all configuration
  getConfig() {
    try {
      const stored = localStorage.getItem(this.storageKey);
      return stored ? JSON.parse(stored) : {
        openaiApiKey: '',
        anthropicApiKey: '',
        semrushApiKey: '',
        googleSearchConsole: {
          enabled: false,
          email: '',
          accessToken: '',
        },
        googleAnalytics: {
          enabled: false,
          propertyId: '',
          accessToken: '',
        },
      };
    } catch (error) {
      console.error('Error loading config:', error);
      return this.getDefaultConfig();
    }
  }

  // Save configuration
  saveConfig(config) {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(config));
      return true;
    } catch (error) {
      console.error('Error saving config:', error);
      return false;
    }
  }

  // Get specific API key
  getApiKey(service) {
    const config = this.getConfig();
    return config[service] || '';
  }

  // Update specific API key
  updateApiKey(service, key) {
    const config = this.getConfig();
    config[service] = key;
    return this.saveConfig(config);
  }

  getDefaultConfig() {
    return {
      openaiApiKey: '',
      anthropicApiKey: '',
      semrushApiKey: '',
      googleSearchConsole: {
        enabled: false,
        email: '',
        accessToken: '',
      },
      googleAnalytics: {
        enabled: false,
        propertyId: '',
        accessToken: '',
      },
    };
  }

  // Clear all configuration
  clearConfig() {
    localStorage.removeItem(this.storageKey);
  }
}

export const configManager = new ConfigManager();
export default configManager;