/**
 * Kliq365 PeerTube Authentication Module
 * Proprietary Software - Copyright © 2026 Kliq365.com
 * All Rights Reserved
 */

const axios = require('axios');
const crypto = require('crypto');

class Kliq365PeerTubeAuth {
  constructor(instanceUrl, username, password) {
    this.instanceUrl = instanceUrl;
    this.username = username;
    this.password = password;
    this.accessToken = null;
    this.refreshToken = null;
    this.tokenExpiry = null;
    this.clientId = null;
    this.clientSecret = null;
    this.loginAttempts = 0;
    this.lockedUntil = null;
    this.sessionId = this.generateSessionId();
  }

  generateSessionId() {
    return `kliq365-${crypto.randomBytes(16).toString('hex')}`;
  }

  isLocked() {
    if (this.lockedUntil && Date.now() < this.lockedUntil) {
      return true;
    }
    if (this.lockedUntil && Date.now() >= this.lockedUntil) {
      this.loginAttempts = 0;
      this.lockedUntil = null;
    }
    return false;
  }

  async getClientCredentials() {
    if (this.clientId && this.clientSecret) {
      return {
        clientId: this.clientId,
        clientSecret: this.clientSecret
      };
    }

    try {
      const response = await axios.get(
        `${this.instanceUrl}/api/v1/oauth-clients/local`,
        {
          headers: {
            'User-Agent': 'Kliq365-PeerTube-Integration/1.0',
            'X-Session-ID': this.sessionId
          }
        }
      );

      this.clientId = response.data.client_id;
      this.clientSecret = response.data.client_secret;

      console.log('[Kliq365 Auth] Client credentials obtained');

      return {
        clientId: this.clientId,
        clientSecret: this.clientSecret
      };
    } catch (error) {
      console.error('[Kliq365 Auth] Failed to get client credentials:', error.message);
      throw new Error('Failed to obtain OAuth client credentials');
    }
  }

  async authenticate() {
    if (this.isLocked()) {
      const remainingTime = Math.ceil((this.lockedUntil - Date.now()) / 1000);
      throw new Error(`Account locked. Try again in ${remainingTime} seconds`);
    }

    try {
      const { clientId, clientSecret } = await this.getClientCredentials();

      const params = new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: 'password',
        response_type: 'code',
        username: this.username,
        password: this.password
      });

      const response = await axios.post(
        `${this.instanceUrl}/api/v1/users/token`,
        params.toString(),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'User-Agent': 'Kliq365-PeerTube-Integration/1.0',
            'X-Session-ID': this.sessionId
          }
        }
      );

      this.accessToken = response.data.access_token;
      this.refreshToken = response.data.refresh_token;
      this.tokenExpiry = Date.now() + (response.data.expires_in * 1000);
      this.loginAttempts = 0;

      console.log('[Kliq365 Auth] Authentication successful');
      console.log('[Kliq365 Auth] Token expires in:', response.data.expires_in, 'seconds');

      return {
        success: true,
        accessToken: this.accessToken,
        expiresIn: response.data.expires_in,
        sessionId: this.sessionId
      };
    } catch (error) {
      this.loginAttempts++;
      
      if (this.loginAttempts >= 5) {
        this.lockedUntil = Date.now() + (15 * 60 * 1000); // 15 minutes
        console.error('[Kliq365 Auth] Account locked due to multiple failed attempts');
      }

      console.error('[Kliq365 Auth] Authentication failed:', error.response?.data || error.message);
      throw new Error('Authentication failed. Please check your credentials.');
    }
  }

  async refreshAccessToken() {
    if (!this.refreshToken) {
      console.log('[Kliq365 Auth] No refresh token available, re-authenticating');
      return await this.authenticate();
    }

    try {
      const { clientId, clientSecret } = await this.getClientCredentials();

      const params = new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: 'refresh_token',
        refresh_token: this.refreshToken
      });

      const response = await axios.post(
        `${this.instanceUrl}/api/v1/users/token`,
        params.toString(),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'User-Agent': 'Kliq365-PeerTube-Integration/1.0',
            'X-Session-ID': this.sessionId
          }
        }
      );

      this.accessToken = response.data.access_token;
      this.tokenExpiry = Date.now() + (response.data.expires_in * 1000);

      console.log('[Kliq365 Auth] Token refreshed successfully');

      return {
        success: true,
        accessToken: this.accessToken,
        expiresIn: response.data.expires_in
      };
    } catch (error) {
      console.error('[Kliq365 Auth] Token refresh failed:', error.response?.data || error.message);
      console.log('[Kliq365 Auth] Attempting full re-authentication');
      return await this.authenticate();
    }
  }

  async ensureValidToken() {
    const threshold = 5 * 60 * 1000; // 5 minutes

    if (!this.accessToken) {
      console.log('[Kliq365 Auth] No token available, authenticating');
      return await this.authenticate();
    }

    if (Date.now() >= this.tokenExpiry - threshold) {
      console.log('[Kliq365 Auth] Token expiring soon, refreshing');
      return await this.refreshAccessToken();
    }

    return {
      success: true,
      accessToken: this.accessToken
    };
  }

  getAuthHeaders() {
    return {
      'Authorization': `Bearer ${this.accessToken}`,
      'Content-Type': 'application/json',
      'User-Agent': 'Kliq365-PeerTube-Integration/1.0',
      'X-Session-ID': this.sessionId
    };
  }

  isAuthenticated() {
    return this.accessToken !== null && Date.now() < this.tokenExpiry;
  }

  getTokenInfo() {
    if (!this.accessToken) {
      return {
        authenticated: false,
        message: 'Not authenticated'
      };
    }

    const remainingTime = Math.max(0, this.tokenExpiry - Date.now());
    const remainingMinutes = Math.floor(remainingTime / 60000);

    return {
      authenticated: true,
      sessionId: this.sessionId,
      expiresIn: remainingTime,
      expiresInMinutes: remainingMinutes,
      willExpireSoon: remainingTime < 5 * 60 * 1000
    };
  }

  async validateToken() {
    if (!this.isAuthenticated()) {
      return false;
    }

    try {
      await axios.get(
        `${this.instanceUrl}/api/v1/users/me`,
        { 
          headers: this.getAuthHeaders(),
          timeout: 5000
        }
      );
      return true;
    } catch (error) {
      console.error('[Kliq365 Auth] Token validation failed');
      return false;
    }
  }

  logout() {
    this.accessToken = null;
    this.refreshToken = null;
    this.tokenExpiry = null;
    this.sessionId = this.generateSessionId();
    console.log('[Kliq365 Auth] Logged out successfully');
  }

  getStatus() {
    return {
      authenticated: this.isAuthenticated(),
      locked: this.isLocked(),
      loginAttempts: this.loginAttempts,
      sessionId: this.sessionId,
      instanceUrl: this.instanceUrl,
      username: this.username,
      tokenInfo: this.getTokenInfo()
    };
  }
}

module.exports = Kliq365PeerTubeAuth;
