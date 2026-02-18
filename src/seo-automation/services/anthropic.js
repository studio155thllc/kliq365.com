// Anthropic Claude API Integration
// Alternative to OpenAI for content editing and generation

class AnthropicService {
  constructor() {
    this.baseURL = 'https://api.anthropic.com/v1';
    this.configManager = null;
  }

  setConfigManager(configManager) {
    this.configManager = configManager;
  }

  async getApiKey() {
    if (!this.configManager) {
      throw new Error('Config manager not initialized');
    }
    const apiKey = this.configManager.getApiKey('anthropicApiKey');
    if (!apiKey) {
      throw new Error('Anthropic API key not configured');
    }
    return apiKey;
  }

  async makeRequest(endpoint, options = {}) {
    const apiKey = await this.getApiKey();
    
    const response = await fetch(`${this.baseURL}${endpoint}`, {
      ...options,
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: { message: 'Unknown error' } }));
      throw new Error(error.error?.message || `API request failed: ${response.status}`);
    }

    return response.json();
  }

  // Edit content with Claude
  async editContent(content, options = {}) {
    const {
      model = 'claude-3-opus-20240229',
      maxTokens = 2000,
      instructions = 'Edit this content for grammar, clarity, and SEO optimization. Maintain the original meaning and tone.',
    } = options;

    try {
      const response = await this.makeRequest('/messages', {
        method: 'POST',
        body: JSON.stringify({
          model,
          max_tokens: maxTokens,
          messages: [
            {
              role: 'user',
              content: `${instructions}\n\nPlease edit and improve the following content:\n\n${content}`,
            },
          ],
        }),
      });

      const editedContent = response.content[0]?.text || content;

      return {
        editedContent,
        suggestions: [],
        readabilityScore: 85, // Can be calculated similarly to OpenAI
        model: response.model,
      };
    } catch (error) {
      console.error('Anthropic API error:', error);
      throw error;
    }
  }

  // Generate content brief with Claude
  async generateContentBrief(keyword, audience = '', options = {}) {
    const { model = 'claude-3-opus-20240229' } = options;

    const prompt = `Create a comprehensive SEO content brief for the keyword "${keyword}"${audience ? ` targeting ${audience}` : ''}.

Include:
1. Recommended H1 and H2 headings structure
2. Target word count
3. Primary and secondary keywords with recommended density
4. Questions to answer (People Also Ask style)
5. Search intent analysis
6. Competitor analysis and content gaps

Format the response as JSON.`;

    try {
      const response = await this.makeRequest('/messages', {
        method: 'POST',
        body: JSON.stringify({
          model,
          max_tokens: 4000,
          messages: [
            {
              role: 'user',
              content: prompt,
            },
          ],
        }),
      });

      const content = response.content[0]?.text;
      const brief = JSON.parse(content);

      return {
        ...brief,
        generatedAt: new Date().toISOString(),
      };
    } catch (error) {
      console.error('Anthropic API error:', error);
      throw error;
    }
  }
}

export const anthropicService = new AnthropicService();
export default anthropicService;