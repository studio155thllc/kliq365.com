import React, { createContext, useState, useContext, useEffect } from 'react';
import { apiClient } from '@/api/standaloneClient';
import { getAuthSessionEpoch, useSyncStore } from '@/store/syncStore';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const [authError, setAuthError] = useState(null);

  useEffect(() => {
    checkUserAuth();
  }, []);

  const checkUserAuth = async () => {
    try {
      setIsLoadingAuth(true);
      setAuthError(null);
      const token = apiClient.auth.getToken?.() ?? (typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null);
      if (!token) {
        setUser(null);
        setIsAuthenticated(false);
        setIsLoadingAuth(false);
        return;
      }
      const epochAtStart = getAuthSessionEpoch();
      const currentUser = await apiClient.auth.me();
      if (
        epochAtStart !== getAuthSessionEpoch() ||
        !(apiClient.auth.getToken?.() ?? (typeof window !== 'undefined' && localStorage.getItem('auth_token')))
      ) {
        setUser(null);
        setIsAuthenticated(false);
        return;
      }
      setUser(currentUser);
      setIsAuthenticated(true);
    } catch (error) {
      console.error('User auth check failed:', error);
      setUser(null);
      setIsAuthenticated(false);
      if (error?.status === 401 || error?.status === 403) {
        setAuthError({ type: 'auth_required', message: 'Authentication required' });
        try {
          useSyncStore.getState().logout?.({ redirectTo: false });
        } catch {
          /* ignore */
        }
      }
    } finally {
      setIsLoadingAuth(false);
    }
  };

  const logout = (shouldRedirect = true) => {
    setUser(null);
    setIsAuthenticated(false);
    apiClient.auth.logout?.();
    try {
      useSyncStore.getState().logout?.({
        redirectTo: shouldRedirect ? '/login' : false,
      });
    } catch {
      if (shouldRedirect && typeof window !== 'undefined') {
        window.location.replace('/login');
      }
    }
  };

  const navigateToLogin = () => {
    if (typeof window !== 'undefined') {
      window.location.href = '/login';
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      isAuthenticated,
      isLoadingAuth,
      authError,
      logout,
      navigateToLogin,
      checkAppState: checkUserAuth
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
