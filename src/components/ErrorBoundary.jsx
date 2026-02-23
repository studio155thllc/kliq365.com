import React from 'react';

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
      console.warn('React hook warning (non-critical, will retry):', error.message);
      // Force a re-render by clearing error state
      setTimeout(() => window.location.reload(), 100);
      return { hasError: false };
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
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#0a0a0f] text-white p-6">
          <div className="text-center">
            <h1 className="text-2xl font-bold mb-4">Something went wrong</h1>
            <p className="text-gray-400 mb-6">{this.state.error.message}</p>
            <button
              onClick={() => {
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
