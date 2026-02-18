# Database Guide

This guide explains the database architecture and usage in the SEO Automation Tool.

## Overview

The SEO Automation Tool uses **IndexedDB** for client-side data storage. This provides:

- ✅ Persistent local storage
- ✅ Fast data access
- ✅ Offline functionality
- ✅ Large storage capacity
- ✅ Structured data storage

## Database Schema

### Stores (Object Stores)

1. **workflows** - Saved automation workflows
2. **contentBriefs** - Generated content briefs
3. **keywordAnalyses** - Keyword research results
4. **serpData** - SERP scraping results
5. **clientReports** - Generated client reports
6. **clients** - Client information
7. **contentDecay** - Content decay tracking data
8. **interlinking** - Interlinking opportunities
9. **contentEdits** - Content editing history (optional)

## Usage Examples

### Import Database Service

```javascript
import { databaseService } from './services';

// Initialize (usually done automatically)
await databaseService.init();
```

### Workflows

```javascript
// Save a workflow
const workflow = {
  name: 'Auto Content Editor',
  description: 'Automatically proofread blog posts',
  nodes: [
    { id: 'n1', type: 'trigger', label: 'New Blog Post' },
    { id: 'n2', type: 'llm', label: 'ChatGPT Editor' },
  ],
  active: true,
};

const workflowId = await databaseService.saveWorkflow(workflow);

// Get all workflows
const workflows = await databaseService.getWorkflows();

// Get specific workflow
const workflow = await databaseService.getWorkflow(workflowId);

// Update workflow
await databaseService.update('workflows', { ...workflow, active: false });

// Delete workflow
await databaseService.deleteWorkflow(workflowId);
```

### Content Briefs

```javascript
// Save a content brief
const brief = {
  keyword: 'SEO automation',
  audience: 'SEO professionals',
  brief: {
    headings: [...],
    keywords: [...],
    // ... other brief data
  },
};

await databaseService.saveContentBrief(brief);

// Get all briefs
const briefs = await databaseService.getContentBriefs();
```

### Keyword Analyses

```javascript
// Save keyword analysis
const analysis = {
  keywords: ['SEO automation', 'keyword research'],
  results: [
    { keyword: 'SEO automation', searchVolume: 12000, cpc: 2.5, ... },
    // ... more results
  ],
};

await databaseService.saveKeywordAnalysis(analysis);

// Get all analyses
const analyses = await databaseService.getKeywordAnalyses();
```

### Clients

```javascript
// Add a client
const client = {
  name: 'Acme Corp',
  website: 'acmecorp.com',
  email: 'contact@acmecorp.com',
};

const clientId = await databaseService.saveClient(client);

// Get all clients
const clients = await databaseService.getClients();

// Get specific client
const client = await databaseService.getClient(clientId);
```

### Reports

```javascript
// Save a report
const report = {
  clientId: 1,
  dateRange: 'last-30-days',
  overview: { ... },
  topKeywords: [ ... ],
  topPages: [ ... ],
};

await databaseService.saveReport(report);

// Get reports for a client
const reports = await databaseService.getReports(clientId);

// Get all reports
const allReports = await databaseService.getReports();
```

### Content Decay

```javascript
// Save content decay data
await databaseService.saveContentDecayData({
  url: '/blog/seo-guide',
  trafficChange: -45,
  rankingChange: -8,
  status: 'critical',
});

// Get all content decay data
const decayData = await databaseService.getContentDecayData();
```

### Interlinking

```javascript
// Save interlinking opportunities
await databaseService.saveInterlinkingOpportunities(
  'https://yoursite.com/blog/article',
  [
    {
      targetPage: '/blog/related-article',
      anchorText: 'related topic',
      relevance: 95,
    },
  ]
);

// Get opportunities for a URL
const opportunities = await databaseService.getInterlinkingOpportunities(
  'https://yoursite.com/blog/article'
);
```

## Data Export/Import

### Export All Data

```javascript
const exportData = await databaseService.exportData();

// Save to file
const blob = new Blob([JSON.stringify(exportData, null, 2)], {
  type: 'application/json',
});
const url = URL.createObjectURL(blob);
const a = document.createElement('a');
a.href = url;
a.download = 'seo-automation-backup.json';
a.click();
```

### Import Data

```javascript
// Read file
const fileInput = document.createElement('input');
fileInput.type = 'file';
fileInput.accept = 'application/json';
fileInput.onchange = async (e) => {
  const file = e.target.files[0];
  const text = await file.text();
  const data = JSON.parse(text);
  
  await databaseService.importData(data);
};
```

## Indexes

Each store has indexes for efficient querying:

- **workflows**: `name`, `active`, `createdAt`
- **contentBriefs**: `keyword`, `createdAt`
- **keywordAnalyses**: `createdAt`
- **serpData**: `keyword`, `createdAt`
- **clientReports**: `clientId`, `dateRange`, `createdAt`
- **clients**: `name`, `website` (unique)
- **contentDecay**: `url` (unique), `status`, `updatedAt`
- **interlinking**: `url`, `createdAt`

## Querying with Indexes

```javascript
// Get workflows by name
const workflows = await databaseService.getAll('workflows', 'name', 'Auto Editor');

// Get recent content briefs
const recentBriefs = await databaseService.getAll('contentBriefs', 'createdAt');
// Then sort: recentBriefs.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
```

## Error Handling

```javascript
try {
  await databaseService.init();
  const workflows = await databaseService.getWorkflows();
} catch (error) {
  console.error('Database error:', error);
  
  if (error.name === 'QuotaExceededError') {
    // Handle storage quota exceeded
    alert('Storage quota exceeded. Please clear some data.');
  } else if (error.name === 'InvalidStateError') {
    // Handle database version mismatch
    // Clear and reinitialize
    indexedDB.deleteDatabase('seo-automation-db');
    await databaseService.init();
  }
}
```

## Storage Limits

- **Chrome/Edge**: ~60% of available disk space
- **Firefox**: ~50% of available disk space
- **Safari**: ~1GB (can be increased)

Check quota:

```javascript
navigator.storage.estimate().then(estimate => {
  console.log('Quota:', estimate.quota);
  console.log('Usage:', estimate.usage);
});
```

## Migration Strategy

When updating the database schema:

1. Increment `dbVersion` in `database.js`
2. Handle migration in `onupgradeneeded`
3. Migrate existing data if needed

Example:

```javascript
request.onupgradeneeded = (event) => {
  const db = event.target.result;
  const oldVersion = event.oldVersion;
  
  if (oldVersion < 2) {
    // Migration from v1 to v2
    // Add new stores, indexes, etc.
  }
};
```

## Backend Integration (Future)

For production, consider:

1. **Sync to Backend**: Periodically sync IndexedDB to backend
2. **Conflict Resolution**: Handle conflicts when syncing
3. **Offline Support**: Continue working offline, sync when online
4. **User Accounts**: Associate data with user accounts

Example sync structure:

```javascript
// Sync workflows to backend
async function syncWorkflows() {
  const workflows = await databaseService.getWorkflows();
  
  for (const workflow of workflows) {
    if (!workflow.syncedAt || workflow.updatedAt > workflow.syncedAt) {
      await fetch('/api/workflows', {
        method: 'POST',
        body: JSON.stringify(workflow),
      });
      
      await databaseService.update('workflows', {
        ...workflow,
        syncedAt: new Date().toISOString(),
      });
    }
  }
}
```

## Best Practices

1. **Always initialize**: Call `init()` before using database
2. **Handle errors**: Wrap database calls in try-catch
3. **Check quota**: Monitor storage usage
4. **Backup regularly**: Export data periodically
5. **Clean up**: Remove old/unused data
6. **Index wisely**: Don't create unnecessary indexes
7. **Batch operations**: Use transactions for multiple operations

## Troubleshooting

### Database Won't Open
- Clear browser storage
- Check browser console for errors
- Try incognito mode

### Data Not Persisting
- Check if browser allows storage
- Verify database initialization
- Check for errors in console

### Performance Issues
- Use indexes for queries
- Limit result sets
- Batch operations in transactions

---

For more information, see the [IndexedDB MDN Documentation](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API).