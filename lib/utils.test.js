import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import {
  getCurrentTime,
  escapeHtml,
  isPasteExpired,
  isPasteViewLimitExceeded,
  isPasteAvailable
} from './utils.js';

describe('Utils - Helper Functions', () => {
  describe('getCurrentTime()', () => {
    it('should return current timestamp when not in test mode', () => {
      const before = Date.now();
      const result = getCurrentTime({});
      const after = Date.now();

      expect(result).toBeGreaterThanOrEqual(before);
      expect(result).toBeLessThanOrEqual(after);
    });

    it('should return current timestamp when TEST_MODE is not enabled', () => {
      delete process.env.TEST_MODE;
      const req = { headers: { 'x-test-now-ms': '1000000' } };

      const result = getCurrentTime(req);

      expect(result).not.toBe(1000000);
      expect(result).toBeGreaterThan(1000000);
    });

    it('should return test time from header when TEST_MODE is enabled', () => {
      process.env.TEST_MODE = '1';
      const req = { headers: { 'x-test-now-ms': '1234567890' } };

      const result = getCurrentTime(req);

      expect(result).toBe(1234567890);
      delete process.env.TEST_MODE;
    });

    it('should return current time if x-test-now-ms header is invalid', () => {
      process.env.TEST_MODE = '1';
      const req = { headers: { 'x-test-now-ms': 'invalid' } };

      const result = getCurrentTime(req);

      expect(result).toBeGreaterThan(0);
      expect(result).not.toBe('invalid');
      delete process.env.TEST_MODE;
    });

    it('should handle missing request object', () => {
      process.env.TEST_MODE = '1';

      const result = getCurrentTime(null);

      expect(typeof result).toBe('number');
      delete process.env.TEST_MODE;
    });

    it('should handle missing headers', () => {
      process.env.TEST_MODE = '1';
      const req = {};

      const result = getCurrentTime(req);

      expect(typeof result).toBe('number');
      delete process.env.TEST_MODE;
    });
  });

  describe('escapeHtml()', () => {
    it('should escape ampersand', () => {
      expect(escapeHtml('Tom & Jerry')).toBe('Tom &amp; Jerry');
    });

    it('should escape less than', () => {
      expect(escapeHtml('5 < 10')).toBe('5 &lt; 10');
    });

    it('should escape greater than', () => {
      expect(escapeHtml('10 > 5')).toBe('10 &gt; 5');
    });

    it('should escape double quotes', () => {
      expect(escapeHtml('Say "Hello"')).toBe('Say &quot;Hello&quot;');
    });

    it('should escape single quotes', () => {
      expect(escapeHtml("It's working")).toBe('It&#039;s working');
    });

    it('should escape multiple special characters', () => {
      expect(escapeHtml('<script>alert("XSS")</script>'))
        .toBe('&lt;script&gt;alert(&quot;XSS&quot;)&lt;/script&gt;');
    });

    it('should handle text without special characters', () => {
      expect(escapeHtml('Hello World')).toBe('Hello World');
    });

    it('should handle empty string', () => {
      expect(escapeHtml('')).toBe('');
    });

    it('should escape all special characters in one string', () => {
      expect(escapeHtml('& < > " \'')).toBe('&amp; &lt; &gt; &quot; &#039;');
    });
  });

  describe('isPasteExpired()', () => {
    it('should return false when paste has no expiry', () => {
      const paste = { expires_at: null };
      const currentTime = Date.now();

      expect(isPasteExpired(paste, currentTime)).toBe(false);
    });

    it('should return false when current time is before expiry', () => {
      const currentTime = 1000;
      const paste = { expires_at: 2000 };

      expect(isPasteExpired(paste, currentTime)).toBe(false);
    });

    it('should return true when current time equals expiry', () => {
      const currentTime = 1000;
      const paste = { expires_at: 1000 };

      expect(isPasteExpired(paste, currentTime)).toBe(true);
    });

    it('should return true when current time is after expiry', () => {
      const currentTime = 2000;
      const paste = { expires_at: 1000 };

      expect(isPasteExpired(paste, currentTime)).toBe(true);
    });

    it('should handle undefined expires_at', () => {
      const paste = {};
      const currentTime = Date.now();

      expect(isPasteExpired(paste, currentTime)).toBe(false);
    });
  });

  describe('isPasteViewLimitExceeded()', () => {
    it('should return false when max_views is null', () => {
      const paste = { max_views: null, current_views: 5 };

      expect(isPasteViewLimitExceeded(paste)).toBe(false);
    });

    it('should return false when max_views is undefined', () => {
      const paste = { current_views: 5 };

      expect(isPasteViewLimitExceeded(paste)).toBe(false);
    });

    it('should return false when current_views is less than max_views', () => {
      const paste = { max_views: 10, current_views: 5 };

      expect(isPasteViewLimitExceeded(paste)).toBe(false);
    });

    it('should return true when current_views equals max_views', () => {
      const paste = { max_views: 10, current_views: 10 };

      expect(isPasteViewLimitExceeded(paste)).toBe(true);
    });

    it('should return true when current_views exceeds max_views', () => {
      const paste = { max_views: 10, current_views: 15 };

      expect(isPasteViewLimitExceeded(paste)).toBe(true);
    });

    it('should handle zero max_views', () => {
      const paste = { max_views: 0, current_views: 0 };

      expect(isPasteViewLimitExceeded(paste)).toBe(true);
    });
  });

  describe('isPasteAvailable()', () => {
    it('should return false for null paste', () => {
      expect(isPasteAvailable(null, Date.now())).toBe(false);
    });

    it('should return false for undefined paste', () => {
      expect(isPasteAvailable(undefined, Date.now())).toBe(false);
    });

    it('should return true for valid paste with no restrictions', () => {
      const paste = {
        expires_at: null,
        max_views: null,
        current_views: 0
      };

      expect(isPasteAvailable(paste, Date.now())).toBe(true);
    });

    it('should return false when paste is expired', () => {
      const paste = {
        expires_at: 1000,
        max_views: null,
        current_views: 0
      };

      expect(isPasteAvailable(paste, 2000)).toBe(false);
    });

    it('should return false when view limit is exceeded', () => {
      const paste = {
        expires_at: null,
        max_views: 5,
        current_views: 5
      };

      expect(isPasteAvailable(paste, Date.now())).toBe(false);
    });

    it('should return false when both expired and view limit exceeded', () => {
      const paste = {
        expires_at: 1000,
        max_views: 5,
        current_views: 5
      };

      expect(isPasteAvailable(paste, 2000)).toBe(false);
    });

    it('should return true when not expired and within view limit', () => {
      const paste = {
        expires_at: 2000,
        max_views: 10,
        current_views: 3
      };

      expect(isPasteAvailable(paste, 1000)).toBe(true);
    });

    it('should return true when not expired and no view limit', () => {
      const paste = {
        expires_at: 2000,
        max_views: null,
        current_views: 100
      };

      expect(isPasteAvailable(paste, 1000)).toBe(true);
    });

    it('should return true when no expiry and within view limit', () => {
      const paste = {
        expires_at: null,
        max_views: 10,
        current_views: 3
      };

      expect(isPasteAvailable(paste, Date.now())).toBe(true);
    });
  });
});
