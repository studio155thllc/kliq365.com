'use strict';

/**
 * Mobile JWT verification middleware. Reads a Bearer access token, verifies it
 * with the shared tokenManager, loads the user, and attaches req.user /
 * req.userId (matching the web authMiddleware contract).
 */
function createMobileAuth({ tokenManager, findUserDocById }) {
  return async function mobileAuth(req, res, next) {
    try {
      const header = String(req.headers.authorization || '');
      const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
      if (!token) return res.status(401).json({ error: 'Missing bearer token' });

      const decoded = tokenManager.verifyAccess(token);
      if (!decoded || !decoded.userId) return res.status(401).json({ error: 'Invalid or expired token' });

      const user = await findUserDocById(decoded.userId);
      if (!user) return res.status(401).json({ error: 'User not found' });

      req.user = user;
      req.userId = user.id;
      req.token = token;
      return next();
    } catch (err) {
      return res.status(401).json({ error: 'Authentication failed' });
    }
  };
}

module.exports = { createMobileAuth };
