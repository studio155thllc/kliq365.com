// OpenAI API Integration
// Handles ChatGPT API calls for content editing and generation

class OpenAIService {
  constructor() {
    this.baseURL = 'https://api.openai.com/v1';
    this.configManager = null; // Will be injected
  }

  setConfigManager(configManager) {
    this.configManager = configManager;
  }

  async getApiKey() {
    if (!this.configManager) {
      throw new Error('Config manager not initialized');
    }
    const apiKey = this.configManager.getApiKey('openaiApiKey');
    if (!apiKey) {
      throw new Error('OpenAI API key not configured');
    }
    return apiKey;
  }

  async makeRequest(endpoint, options = {}) {
    const apiKey = await this.getApiKey();
    
    const response = await fetch(`${this.baseURL}${endpoint}`, {
      ...options,
      headers: {
        'Authorization': `Bearer ${apiKey}`,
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

  // Edit content with GPT
  async editContent(content, options = {}) {
    const {
      model = 'gpt-4',
      temperature = 0.7,
      maxTokens = 2000,
      instructions = 'Edit this content for grammar, clarity, and SEO optimization. Maintain the original meaning and tone.',
    } = options;

    try {
      const response = await this.makeRequest('/chat/completions', {
        method: 'POST',
        body: JSON.stringify({
          model,
          messages: [
            {
              role: 'system',
              content: instructions,
            },
            {
              role: 'user',
              content: `Please edit and improve the following content:\n\n${content}`,
            },
          ],
          temperature,
          max_tokens: maxTokens,
        }),
      });

      const editedContent = response.choices[0]?.message?.content || content;
      
      // Analyze improvements
      const suggestions = await this.analyzeImprovements(content, editedContent);

      return {
        editedContent,
        suggestions,
        readabilityScore: this.calculateReadabilityScore(editedContent),
        model: response.model,
        usage: response.usage,
      };
    } catch (error) {
      console.error('OpenAI API error:', error);
      throw error;
    }
  }

  // Generate content brief
  async generateContentBrief(keyword, audience = '', options = {}) {
    const {
      model = 'gpt-4',
      includeCompetitorAnalysis = true,
    } = options;

    const prompt = `Create a comprehensive SEO content brief for the keyword "${keyword}"${audience ? ` targeting ${audience}` : ''}.

Include:
1. Recommended H1 and H2 headings structure
2. Target word count
3. Primary and secondary keywords with recommended density
4. Questions to answer (People Also Ask style)
5. Search intent analysis
6. ${includeCompetitorAnalysis ? 'Competitor analysis and content gaps' : ''}

Format the response as JSON with the following structure:
{
  "targetKeyword": "${keyword}",
  "searchIntent": "...",
  "wordCount": "...",
  "headings": [{"level": "H1/H2", "title": "...", "wordCount": number}],
  "keywords": [{"keyword": "...", "density": "...", "position": "..."}],
  "questions": ["..."],
  "competitorAnalysis": [{"url": "...", "title": "...", "wordCount": number}]
}`;

    try {
      const response = await this.makeRequest('/chat/completions', {
        method: 'POST',
        body: JSON.stringify({
          model,
          messages: [
            {
              role: 'system',
              content: 'You are an expert SEO content strategist. Provide detailed, actionable content briefs.',
            },
            {
              role: 'user',
              content: prompt,
            },
          ],
          temperature: 0.7,
          response_format: { type: 'json_object' },
        }),
      });

      const content = response.choices[0]?.message?.content;
      const brief = JSON.parse(content);

      return {
        ...brief,
        generatedAt: new Date().toISOString(),
      };
    } catch (error) {
      console.error('OpenAI API error:', error);
      throw error;
    }
  }

  // Generate H2 ideas based on topic
  async generateH2Ideas(topic, count = 10) {
    try {
      const response = await this.makeRequest('/chat/completions', {
        method: 'POST',
        body: JSON.stringify({
          model: 'gpt-4',
          messages: [
            {
              role: 'system',
              content: 'Generate SEO-optimized H2 heading ideas. Return as JSON array.',
            },
            {
              role: 'user',
              content: `Generate ${count} H2 heading ideas for a blog post about "${topic}". Return as JSON array: ["heading1", "heading2", ...]`,
            },
          ],
          temperature: 0.8,
          response_format: { type: 'json_object' },
        }),
      });

      const content = response.choices[0]?.message?.content;
      const parsed = JSON.parse(content);
      return Array.isArray(parsed) ? parsed : parsed.headings || [];
    } catch (error) {
      console.error('OpenAI API error:', error);
      throw error;
    }
  }

  // Analyze improvements between original and edited content
  async analyzeImprovements(original, edited) {
    // Simple analysis - can be enhanced with more sophisticated comparison
    const suggestions = [];
    
    if (edited.length > original.length) {
      suggestions.push({
        type: 'expansion',
        text: 'Content expanded for clarity',
        count: 1,
      });
    }

    // Check for common improvements
    const wordCountDiff = edited.split(' ').length - original.split(' ').length;
    if (wordCountDiff > 0) {
      suggestions.push({
        type: 'clarity',
        text: 'Improved sentence structure',
        count: Math.ceil(wordCountDiff / 50),
      });
    }

    return suggestions;
  }

  // Calculate readability score (simplified Flesch Reading Ease)
  calculateReadabilityScore(text) {
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const words = text.split(/\s+/).filter(w => w.length > 0);
    const syllables = words.reduce((count, word) => {
      return count + this.countSyllables(word);
    }, 0);

    if (sentences.length === 0 || words.length === 0) return 0;

    const avgSentenceLength = words.length / sentences.length;
    const avgSyllablesPerWord = syllables / words.length;

    const score = 206.835 - (1.015 * avgSentenceLength) - (84.6 * avgSyllablesPerWord);
    return Math.max(0, Math.min(100, Math.round(score)));
  }

  countSyllables(word) {
    word = word.toLowerCase();
    if (word.length <= 3) return 1;
    word = word.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '');
    word = word.replace(/^y/, '');
    const matches = word.match(/[aeiouy]{1,2}/g);
    return matches ? matches.length : 1;
  }
}

export const openAIService = new OpenAIService();
export default openAIService;