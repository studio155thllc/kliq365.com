'use strict';

const typesense = require('../../lib/typesense');

async function searchPostIds(query, limit = 50) {
  return typesense.searchIds('posts', query, 'text,author_username', limit);
}

async function searchUserIds(query, limit = 20) {
  return typesense.searchIds('users', query, 'username,name,bio', limit);
}

async function indexPost(post) {
  return typesense.indexPost(post);
}

async function indexUser(user) {
  return typesense.indexUser(user);
}

module.exports = {
  searchPostIds,
  searchUserIds,
  indexPost,
  indexUser,
};
