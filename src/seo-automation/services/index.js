// Centralized service exports
// Initialize all services here

import apiService from './api';
import configManager from './config';
import databaseService from './database';
import openAIService from './openai';
import anthropicService from './anthropic';
import semrushService from './semrush';
import googleService from './google';

// Initialize database on import
databaseService.init().catch(error => {
  console.error('Failed to initialize database:', error);
});

export {
  apiService,
  configManager,
  databaseService,
  openAIService,
  anthropicService,
  semrushService,
  googleService,
};

export default apiService;