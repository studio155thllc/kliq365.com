// Database Service Layer
// Uses IndexedDB for client-side storage, with structure for backend integration

class DatabaseService {
  constructor() {
    this.dbName = 'seo-automation-db';
    this.dbVersion = 1;
    this.db = null;
  }

  // Initialize IndexedDB
  async init() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.dbVersion);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve(this.db);
      };

      request.onupgradeneeded = (event) => {
        const db = event.target.result;

        // Workflows store
        if (!db.objectStoreNames.contains('workflows')) {
          const workflowStore = db.createObjectStore('workflows', { keyPath: 'id', autoIncrement: true });
          workflowStore.createIndex('name', 'name', { unique: false });
          workflowStore.createIndex('active', 'active', { unique: false });
          workflowStore.createIndex('createdAt', 'createdAt', { unique: false });
        }

        // Content Briefs store
        if (!db.objectStoreNames.contains('contentBriefs')) {
          const briefStore = db.createObjectStore('contentBriefs', { keyPath: 'id', autoIncrement: true });
          briefStore.createIndex('keyword', 'keyword', { unique: false });
          briefStore.createIndex('createdAt', 'createdAt', { unique: false });
        }

        // Keyword Analysis store
        if (!db.objectStoreNames.contains('keywordAnalyses')) {
          const analysisStore = db.createObjectStore('keywordAnalyses', { keyPath: 'id', autoIncrement: true });
          analysisStore.createIndex('createdAt', 'createdAt', { unique: false });
        }

        // SERP Data store
        if (!db.objectStoreNames.contains('serpData')) {
          const serpStore = db.createObjectStore('serpData', { keyPath: 'id', autoIncrement: true });
          serpStore.createIndex('keyword', 'keyword', { unique: false });
          serpStore.createIndex('createdAt', 'createdAt', { unique: false });
        }

        // Client Reports store
        if (!db.objectStoreNames.contains('clientReports')) {
          const reportStore = db.createObjectStore('clientReports', { keyPath: 'id', autoIncrement: true });
          reportStore.createIndex('clientId', 'clientId', { unique: false });
          reportStore.createIndex('dateRange', 'dateRange', { unique: false });
          reportStore.createIndex('createdAt', 'createdAt', { unique: false });
        }

        // Interlinking Opportunities store
        if (!db.objectStoreNames.contains('interlinking')) {
          const interlinkingStore = db.createObjectStore('interlinking', { keyPath: 'id', autoIncrement: true });
          interlinkingStore.createIndex('url', 'url', { unique: false });
          interlinkingStore.createIndex('createdAt', 'createdAt', { unique: false });
        }

        // Content Decay store
        if (!db.objectStoreNames.contains('contentDecay')) {
          const decayStore = db.createObjectStore('contentDecay', { keyPath: 'id', autoIncrement: true });
          decayStore.createIndex('url', 'url', { unique: true });
          decayStore.createIndex('status', 'status', { unique: false });
          decayStore.createIndex('updatedAt', 'updatedAt', { unique: false });
        }

        // Clients store
        if (!db.objectStoreNames.contains('clients')) {
          const clientStore = db.createObjectStore('clients', { keyPath: 'id', autoIncrement: true });
          clientStore.createIndex('name', 'name', { unique: false });
          clientStore.createIndex('website', 'website', { unique: true });
        }
      };
    });
  }

  // Generic CRUD operations
  async add(storeName, data) {
    await this.ensureDB();
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([storeName], 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.add({ ...data, createdAt: new Date().toISOString() });

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async get(storeName, id) {
    await this.ensureDB();
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([storeName], 'readonly');
      const store = transaction.objectStore(storeName);
      const request = store.get(id);

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async getAll(storeName, indexName = null, query = null) {
    await this.ensureDB();
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([storeName], 'readonly');
      const store = transaction.objectStore(storeName);
      const source = indexName ? store.index(indexName) : store;
      const request = query ? source.getAll(query) : source.getAll();

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async update(storeName, data) {
    await this.ensureDB();
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([storeName], 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.put({ ...data, updatedAt: new Date().toISOString() });

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async delete(storeName, id) {
    await this.ensureDB();
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction([storeName], 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.delete(id);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async ensureDB() {
    if (!this.db) {
      await this.init();
    }
  }

  // Workflow-specific methods
  async saveWorkflow(workflow) {
    if (workflow.id) {
      return this.update('workflows', workflow);
    }
    return this.add('workflows', workflow);
  }

  async getWorkflows() {
    return this.getAll('workflows');
  }

  async getWorkflow(id) {
    return this.get('workflows', id);
  }

  async deleteWorkflow(id) {
    return this.delete('workflows', id);
  }

  // Content Brief methods
  async saveContentBrief(brief) {
    return this.add('contentBriefs', brief);
  }

  async getContentBriefs() {
    return this.getAll('contentBriefs');
  }

  // Keyword Analysis methods
  async saveKeywordAnalysis(analysis) {
    return this.add('keywordAnalyses', analysis);
  }

  async getKeywordAnalyses() {
    return this.getAll('keywordAnalyses');
  }

  // SERP Data methods
  async saveSERPData(data) {
    return this.add('serpData', data);
  }

  async getSERPData(keyword) {
    const all = await this.getAll('serpData', 'keyword', keyword);
    return all.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];
  }

  // Client methods
  async saveClient(client) {
    if (client.id) {
      return this.update('clients', client);
    }
    return this.add('clients', client);
  }

  async getClients() {
    return this.getAll('clients');
  }

  async getClient(id) {
    return this.get('clients', id);
  }

  // Report methods
  async saveReport(report) {
    return this.add('clientReports', report);
  }

  async getReports(clientId = null) {
    if (clientId) {
      return this.getAll('clientReports', 'clientId', clientId);
    }
    return this.getAll('clientReports');
  }

  // Content Decay methods
  async saveContentDecayData(data) {
    // Update or create
    try {
      const existing = await this.getAll('contentDecay', 'url', data.url);
      if (existing.length > 0) {
        return this.update('contentDecay', { ...existing[0], ...data });
      }
    } catch (e) {
      // Index might not exist yet
    }
    return this.add('contentDecay', data);
  }

  async getContentDecayData() {
    return this.getAll('contentDecay');
  }

  // Interlinking methods
  async saveInterlinkingOpportunities(url, opportunities) {
    return this.add('interlinking', {
      url,
      opportunities,
      analyzedAt: new Date().toISOString(),
    });
  }

  async getInterlinkingOpportunities(url) {
    const all = await this.getAll('interlinking', 'url', url);
    return all.sort((a, b) => new Date(b.analyzedAt) - new Date(a.analyzedAt))[0];
  }

  // Export data (for backup or migration)
  async exportData() {
    await this.ensureDB();
    const data = {
      workflows: await this.getWorkflows(),
      contentBriefs: await this.getContentBriefs(),
      keywordAnalyses: await this.getKeywordAnalyses(),
      serpData: await this.getAll('serpData'),
      clientReports: await this.getAll('clientReports'),
      clients: await this.getClients(),
      contentDecay: await this.getContentDecayData(),
      interlinking: await this.getAll('interlinking'),
      exportedAt: new Date().toISOString(),
    };
    return data;
  }

  // Import data
  async importData(data) {
    await this.ensureDB();
    const transaction = this.db.transaction([
      'workflows',
      'contentBriefs',
      'keywordAnalyses',
      'serpData',
      'clientReports',
      'clients',
      'contentDecay',
      'interlinking',
    ], 'readwrite');

    const promises = [];

    if (data.workflows) {
      data.workflows.forEach(workflow => {
        promises.push(transaction.objectStore('workflows').put(workflow));
      });
    }

    if (data.clients) {
      data.clients.forEach(client => {
        promises.push(transaction.objectStore('clients').put(client));
      });
    }

    // Add other stores similarly

    await Promise.all(promises);
    return { success: true };
  }
}

export const databaseService = new DatabaseService();
export default databaseService;