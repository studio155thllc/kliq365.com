'use strict';

/**
 * Thin search helper for the mobile API. Wraps the gated Typesense client
 * (backend/lib/typesense.js), which no-ops gracefully and lets callers fall
 * back to MongoDB when Typesense is not configured.
 */
const typesense = require('../lib/typesense');

module.exports = {
  enabled: typesense.enabled,
  ensureCollections: typesense.ensureCollections,
  indexPost: typesense.indexPost,
  indexUser: typesense.indexUser,
  searchIds: typesense.searchIds,
};
