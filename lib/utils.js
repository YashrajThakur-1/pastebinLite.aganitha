/**
 * Get current time in milliseconds
 * Supports TEST_MODE with x-test-now-ms header for deterministic testing
 */
function getCurrentTime(req) {
  // Check if TEST_MODE is enabled and x-test-now-ms header is present
  if (process.env.TEST_MODE === '1' && req && req.headers['x-test-now-ms']) {
    const testTime = parseInt(req.headers['x-test-now-ms'], 10);
    if (!isNaN(testTime)) {
      return testTime;
    }
  }
  return Date.now();
}

/**
 * Escape HTML to prevent XSS attacks
 */
function escapeHtml(text) {
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return text.replace(/[&<>"']/g, (m) => map[m]);
}

/**
 * Check if a paste has expired based on TTL
 */
function isPasteExpired(paste, currentTime) {
  if (!paste.expires_at) {
    return false;
  }
  return currentTime >= paste.expires_at;
}

/**
 * Check if a paste has exceeded view limit
 */
function isPasteViewLimitExceeded(paste) {
  if (paste.max_views === null || paste.max_views === undefined) {
    return false;
  }
  return paste.current_views >= paste.max_views;
}

/**
 * Check if paste is available
 */
function isPasteAvailable(paste, currentTime) {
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
}

module.exports = {
  getCurrentTime,
  escapeHtml,
  isPasteExpired,
  isPasteViewLimitExceeded,
  isPasteAvailable
};
