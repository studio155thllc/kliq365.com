// Semrush API Integration
// Handles keyword research and SERP analysis

class SemrushService {
  constructor() {
    this.baseURL = 'https://api.semrush.com';
    this.configManager = null;
  }

  setConfigManager(configManager) {
    this.configManager = configManager;
  }

  async getApiKey() {
    if (!this.configManager) {
      throw new Error('Config manager not initialized');
    }
    const apiKey = this.configManager.getApiKey('semrushApiKey');
    if (!apiKey) {
      throw new Error('Semrush API key not configured');
    }
    return apiKey;
  }

  async makeRequest(params) {
    const apiKey = await this.getApiKey();
    
    const queryString = new URLSearchParams({
      key: apiKey,
      ...params,
    }).toString();

    const response = await fetch(`${this.baseURL}/?${queryString}`);

    if (!response.ok) {
      throw new Error(`Semrush API error: ${response.status}`);
    }

    const text = await response.text();
    return this.parseSemrushResponse(text);
  }

  parseSemrushResponse(text) {
    const lines = text.trim().split('\n');
    if (lines.length < 2) return [];

    const headers = lines[0].split(';');
    return lines.slice(1).map(line => {
      const values = line.split(';');
      const obj = {};
      headers.forEach((header, index) => {
        obj[header.trim()] = values[index]?.trim() || '';
      });
      return obj;
    });
  }

  // Get keyword data
  async getKeywordData(keyword, database = 'us') {
    try {
      const results = await this.makeRequest({
        type: 'phrase_this',
        phrase: keyword,
        database,
        export_columns: 'Ph,Po,Pp,Pd,Nq,Cp,Ur,Tr,Tc,Co,Nr,Td',
      });

      if (results.length === 0) {
        return null;
      }

      const data = results[0];
      return {
        keyword: data.Ph || keyword,
        searchVolume: parseInt(data.Nq || '0', 10),
        cpc: parseFloat(data.Cp || '0'),
        competition: parseFloat(data.Co || '0'),
        difficulty: parseFloat(data.Kd || '0'),
        trend: data.Tr || 'stable',
        intent: this.determineIntent(keyword, data),
      };
    } catch (error) {
      console.error('Semrush API error:', error);
      throw error;
    }
  }

  // Bulk keyword analysis
  async analyzeKeywords(keywords, database = 'us') {
    try {
      const results = await Promise.all(
        keywords.map(keyword => this.getKeywordData(keyword.trim(), database))
      );

      return {
        keywords: results.filter(r => r !== null),
        analyzedAt: new Date().toISOString(),
      };
    } catch (error) {
      console.error('Semrush bulk analysis error:', error);
      throw error;
    }
  }

  // Get SERP data
  async getSERPData(keyword, database = 'us', limit = 10) {
    try {
      const results = await this.makeRequest({
        type: 'phrase_serp',
        phrase: keyword,
        database,
        display_limit: limit,
        export_columns: 'Dn,Ur,Tr,Tc,Co,Nr,Td',
      });

      return results.map((result, index) => ({
        position: index + 1,
        domain: result.Dn || '',
        url: result.Ur || '',
        title: result.Tc || '',
        description: result.Td || '',
        backlinks: parseInt(result.Nr || '0', 10),
        domainAuthority: this.calculateDomainAuthority(result),
      }));
    } catch (error) {
      console.error('Semrush SERP error:', error);
      throw error;
    }
  }

  // Determine search intent
  determineIntent(keyword, data) {
    const keywordLower = keyword.toLowerCase();
    
    if (keywordLower.includes('buy') || keywordLower.includes('price') || keywordLower.includes('cost')) {
      return 'Transactional';
    }
    if (keywordLower.includes('best') || keywordLower.includes('review') || keywordLower.includes('compare')) {
      return 'Commercial';
    }
    if (keywordLower.includes('how') || keywordLower.includes('what') || keywordLower.includes('why')) {
      return 'Informational';
    }
    
    return 'Informational';
  }

  // Calculate domain authority (simplified)
  calculateDomainAuthority(data) {
    const backlinks = parseInt(data.Nr || '0', 10);
    // Simplified calculation - Semrush has its own DA metric
    if (backlinks > 1000000) return 90;
    if (backlinks > 100000) return 80;
    if (backlinks > 10000) return 70;
    if (backlinks > 1000) return 60;
    if (backlinks > 100) return 50;
    return 40;
  }

  // Get keyword suggestions
  async getKeywordSuggestions(keyword, database = 'us') {
    try {
      const results = await this.makeRequest({
        type: 'phrase_this',
        phrase: keyword,
        database,
        export_columns: 'Ph,Nq,Cp,Co',
      });

      return results.slice(0, 10).map(result => ({
        keyword: result.Ph || '',
        searchVolume: parseInt(result.Nq || '0', 10),
        cpc: parseFloat(result.Cp || '0'),
        competition: parseFloat(result.Co || '0'),
      }));
    } catch (error) {
      console.error('Semrush suggestions error:', error);
      throw error;
    }
  }
}

export const semrushService = new SemrushService();
export default semrushService;