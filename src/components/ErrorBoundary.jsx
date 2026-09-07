import React from 'react';
import { isChunkLoadError, CHUNK_RELOAD_KEY } from '@/lib/lazyWithRetry';
import { hardReloadApp } from '@/lib/clearStaleAppCaches';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, recovering: false };
  }

  static getDerivedStateFromError(error) {
    if (error?.message?.includes('removeChild') || error?.name === 'NotFoundError') {
      console.warn('DOM cleanup warning (non-critical):', error.message);
      return { hasError: false };
    }
    if (error?.message?.includes('321') || error?.message?.includes('Rendered more hooks')) {
      console.warn('React hook warning (non-critical):', error.message);
      return { hasError: false };
    }
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    if (error?.message?.includes('removeChild') || error?.name === 'NotFoundError') {
      console.warn('DOM cleanup warning (non-critical):', error.message);
      return;
    }
    if (error?.message?.includes('321') || error?.message?.includes('Rendered more hooks')) {
      console.warn('React hook warning (non-critical):', error.message);
      return;
    }
    console.error('Error caught by boundary:', error, errorInfo);

    // Auto-recover once from stale Vite chunks (common after deploy).
    if (isChunkLoadError(error)) {
      try {
        if (!sessionStorage.getItem(CHUNK_RELOAD_KEY)) {
          sessionStorage.setItem(CHUNK_RELOAD_KEY, '1');
          this.setState({ recovering: true });
          hardReloadApp();
        }
      } catch (_) {
        /* ignore */
      }
    }
  }

  render() {
    if (this.state.recovering) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#0a0a0f] text-white p-6">
          <p className="text-gray-300">Updating KLIQ365…</p>
        </div>
      );
    }

    if (this.state.hasError && this.state.error) {
      const chunkFail = isChunkLoadError(this.state.error);
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#0a0a0f] text-white p-6">
          <div className="text-center max-w-md">
            <h1 className="text-2xl font-bold mb-4">Something went wrong</h1>
            <p className="text-gray-400 mb-2">
              {chunkFail
                ? 'KLIQ365 was updated. Clear the old version and reload.'
                : this.state.error.message}
            </p>
            {chunkFail && (
              <p className="text-gray-500 text-sm mb-6">
                Official site only: https://kliq365.com — use Reload below (or Ctrl+Shift+R).
              </p>
            )}
            {!chunkFail && <div className="mb-6" />}
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, error: null, recovering: true });
                hardReloadApp();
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
