/**
 * Get current time in milliseconds
 * Supports TEST_MODE with x-test-now-ms header for deterministic testing
 */
export const getCurrentTime = (req) => {
  // Check if TEST_MODE is enabled and x-test-now-ms header is present
  if (process.env.TEST_MODE === '1' && req?.headers?.['x-test-now-ms']) {
    const testTime = parseInt(req.headers['x-test-now-ms'], 10);
    if (!isNaN(testTime)) {
      return testTime;
    }
  }
  return Date.now();
};

/**
 * Escape HTML to prevent XSS attacks
 */
export const escapeHtml = (text) => {
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return text.replace(/[&<>"']/g, (m) => map[m]);
};

/**
 * Check if a paste has expired based on TTL
 */
export const isPasteExpired = (paste, currentTime) => {
  if (!paste.expires_at) {
    return false;
  }
  return currentTime >= paste.expires_at;
};

/**
 * Check if a paste has exceeded view limit
 */
export const isPasteViewLimitExceeded = (paste) => {
  if (paste.max_views === null || paste.max_views === undefined) {
    return false;
  }
  return paste.current_views >= paste.max_views;
};

/**
 * Check if paste is available
 */
export const isPasteAvailable = (paste, currentTime) => {
  if (!paste) {
    return false;
  }

  // Check expiry
  if (isPasteExpired(paste, currentTime)) {
    return false;
  }

  // Check view limit
  if (isPasteViewLimitExceeded(paste)) {
    return false;
  }

  return true;
};
