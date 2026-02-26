// errorLogger.js

/**
 * Logs error messages to the console or sends them to a logging service.
 * @param {Error} error - The error object to log.
 * @param {string} [context] - Optional context to provide additional information about where the error occurred.
 */
function logError(error, context) {
    const errorMessage = `Error: ${error.message}`;
    const contextMessage = context ? ` Context: ${context}` : '';
    console.error(errorMessage + contextMessage);
    // Here you can also add code to send the error message to a logging service.
}

/**
 * Logs formatted error messages.
 * @param {string} message - Custom error message.
 */
function logFormattedError(message) {
    const timestamp = new Date().toISOString();
    console.error(`[${timestamp}] Error: ${message}`);
}

module.exports = { logError, logFormattedError };