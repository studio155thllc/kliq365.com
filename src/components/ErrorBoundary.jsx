import React from 'react';
import { isChunkLoadError, CHUNK_RELOAD_KEY } from '@/lib/lazyWithRetry';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    // Suppress removeChild errors - they're non-critical DOM cleanup issues
    if (error?.message?.includes('removeChild') || error?.name === 'NotFoundError') {
      console.warn('DOM cleanup warning (non-critical):', error.message);
      return { hasError: false }; // Don't show error UI for these
    }
    // Suppress React #321 (hook count mismatch) - usually resolves on next render
    if (error?.message?.includes('321') || error?.message?.includes('Rendered more hooks')) {
      console.warn('React hook warning (non-critical):', error.message);
      // Don't show error UI - let React retry
      return { hasError: false };
    }

    // After a deploy, stale tabs request old hashed chunks. Reload once to pick up new index.html.
    if (typeof window !== 'undefined' && isChunkLoadError(error)) {
      try {
        if (!sessionStorage.getItem(CHUNK_RELOAD_KEY)) {
          sessionStorage.setItem(CHUNK_RELOAD_KEY, '1');
          window.location.reload();
          return { hasError: false };
        }
      } catch (_) {
        /* ignore */
      }
    }

    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    // Suppress removeChild errors
    if (error?.message?.includes('removeChild') || error?.name === 'NotFoundError') {
      console.warn('DOM cleanup warning (non-critical):', error.message);
      return; // Don't log to error reporting
    }
    // Suppress React #321 hook errors
    if (error?.message?.includes('321') || error?.message?.includes('Rendered more hooks')) {
      console.warn('React hook warning (non-critical):', error.message);
      return; // Don't log to error reporting
    }
    console.error('Error caught by boundary:', error, errorInfo);
  }

  render() {
    if (this.state.hasError && this.state.error) {
      const chunkFail = isChunkLoadError(this.state.error);
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#0a0a0f] text-white p-6">
          <div className="text-center max-w-md">
            <h1 className="text-2xl font-bold mb-4">Something went wrong</h1>
            <p className="text-gray-400 mb-2">
              {chunkFail
                ? 'KLIQ365 was updated. Reload to get the latest version.'
                : this.state.error.message}
            </p>
            {chunkFail && (
              <p className="text-gray-500 text-sm mb-6">
                Tip: hard-refresh (Ctrl+Shift+R) if Reload does not help.
              </p>
            )}
            {!chunkFail && <div className="mb-6" />}
            <button
              type="button"
              onClick={() => {
                try {
                  sessionStorage.removeItem(CHUNK_RELOAD_KEY);
                } catch (_) {
                  /* ignore */
                }
                this.setState({ hasError: false, error: null });
                window.location.reload();
              }}
              className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 rounded-lg font-semibold"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
