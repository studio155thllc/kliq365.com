/**
 * Error Logger Utility
 * Logs errors with timestamps and context.
 */

class ErrorLogger {
    static logError(error, context = '') {
        const timestamp = new Date().toISOString();
        console.error(`[${timestamp}] Error: ${error.message}\nContext: ${context}`);
    }

    static logWarning(warning, context = '') {
        const timestamp = new Date().toISOString();
        console.warn(`[${timestamp}] Warning: ${warning}\nContext: ${context}`);
    }

    static logInfo(message, context = '') {
        const timestamp = new Date().toISOString();
        console.info(`[${timestamp}] Info: ${message}\nContext: ${context}`);
    }
}

export default ErrorLogger;
