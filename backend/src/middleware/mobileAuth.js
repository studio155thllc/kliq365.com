'use strict';

const { mobileHeaders } = require('../utils/mobileHelpers');

/**
 * Attach parsed mobile client headers to req.mobile.
 */
function attachMobileContext(req, _res, next) {
  req.mobile = mobileHeaders(req);
  next();
}

/**
 * JWT gate for mobile routes — wraps the shared server authMiddleware.
 */
function createMobileAuth(deps) {
  const { authMiddleware } = deps;
  const requireAuth = [attachMobileContext, authMiddleware];
  return { attachMobileContext, requireAuth, authMiddleware };
}

module.exports = { attachMobileContext, createMobileAuth };
