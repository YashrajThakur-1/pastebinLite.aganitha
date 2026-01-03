import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import request from 'supertest';

// Create mock functions
const mockKVClient = {
  get: jest.fn(),
  set: jest.fn(),
  expire: jest.fn()
};

const mockGetKVClient = jest.fn(() => mockKVClient);
const mockNanoid = jest.fn(() => 'test123abc');

// Mock modules before importing
jest.unstable_mockModule('./lib/db.js', () => ({
  getKVClient: mockGetKVClient
}));

jest.unstable_mockModule('nanoid', () => ({
  customAlphabet: () => mockNanoid
}));

// Import after mocking
const { default: app } = await import('./index.js');

describe('Pastebin API Endpoints', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /api/healthz', () => {
    it('should return ok: true when database is accessible', async () => {
      mockKVClient.get.mockResolvedValue(null);

      const response = await request(app)
        .get('/api/healthz');

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ ok: true });
      expect(response.headers['content-type']).toMatch(/application\/json/);
    });

    it('should return ok: false when database fails', async () => {
      mockKVClient.get.mockRejectedValue(new Error('Database error'));

      const response = await request(app)
        .get('/api/healthz');

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ ok: false });
    });
  });

  describe('POST /api/pastes', () => {
    it('should create a paste with valid content', async () => {
      mockKVClient.set.mockResolvedValue('OK');
      mockKVClient.expire.mockResolvedValue(1);

      const response = await request(app)
        .post('/api/pastes')
        .send({ content: 'Hello World' });

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('id');
      expect(response.body).toHaveProperty('url');
      expect(response.body.url).toContain('/p/');
    });

    it('should return 400 if content is missing', async () => {
      const response = await request(app)
        .post('/api/pastes')
        .send({});

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('content is required');
    });

    it('should return 400 if content is empty string', async () => {
      const response = await request(app)
        .post('/api/pastes')
        .send({ content: '   ' });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
    });

    it('should return 400 if content is not a string', async () => {
      const response = await request(app)
        .post('/api/pastes')
        .send({ content: 123 });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('must be a non-empty string');
    });

    it('should create paste with ttl_seconds', async () => {
      mockKVClient.set.mockResolvedValue('OK');
      mockKVClient.expire.mockResolvedValue(1);

      const response = await request(app)
        .post('/api/pastes')
        .send({
          content: 'Test content',
          ttl_seconds: 3600
        });

      expect(response.status).toBe(201);
      expect(mockKVClient.expire).toHaveBeenCalledWith(
        expect.stringContaining('paste:'),
        3600
      );
    });

    it('should return 400 if ttl_seconds is not an integer', async () => {
      const response = await request(app)
        .post('/api/pastes')
        .send({
          content: 'Test',
          ttl_seconds: 'invalid'
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('ttl_seconds must be an integer');
    });

    it('should return 400 if ttl_seconds is less than 1', async () => {
      const response = await request(app)
        .post('/api/pastes')
        .send({
          content: 'Test',
          ttl_seconds: 0
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('ttl_seconds must be an integer >= 1');
    });

    it('should create paste with max_views', async () => {
      mockKVClient.set.mockResolvedValue('OK');

      const response = await request(app)
        .post('/api/pastes')
        .send({
          content: 'Test content',
          max_views: 10
        });

      expect(response.status).toBe(201);
      expect(mockKVClient.set).toHaveBeenCalled();

      const savedData = JSON.parse(mockKVClient.set.mock.calls[0][1]);
      expect(savedData.max_views).toBe(10);
      expect(savedData.current_views).toBe(0);
    });

    it('should return 400 if max_views is not an integer', async () => {
      const response = await request(app)
        .post('/api/pastes')
        .send({
          content: 'Test',
          max_views: 3.5
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('max_views must be an integer');
    });

    it('should return 400 if max_views is less than 1', async () => {
      const response = await request(app)
        .post('/api/pastes')
        .send({
          content: 'Test',
          max_views: 0
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('max_views must be an integer >= 1');
    });

    it('should create paste with both ttl_seconds and max_views', async () => {
      mockKVClient.set.mockResolvedValue('OK');
      mockKVClient.expire.mockResolvedValue(1);

      const response = await request(app)
        .post('/api/pastes')
        .send({
          content: 'Test content',
          ttl_seconds: 3600,
          max_views: 5
        });

      expect(response.status).toBe(201);
      expect(mockKVClient.set).toHaveBeenCalled();
      expect(mockKVClient.expire).toHaveBeenCalledWith(
        expect.stringContaining('paste:'),
        3600
      );
    });

    it('should handle database errors gracefully', async () => {
      mockKVClient.set.mockRejectedValue(new Error('Database error'));

      const response = await request(app)
        .post('/api/pastes')
        .send({ content: 'Test' });

      expect(response.status).toBe(500);
      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toBe('Internal server error');
    });
  });

  describe('GET /api/pastes/:id', () => {
    it('should return paste content when paste exists and is available', async () => {
      const mockPaste = {
        id: 'test123',
        content: 'Hello World',
        created_at: Date.now(),
        expires_at: null,
        max_views: null,
        current_views: 0
      };

      mockKVClient.get.mockResolvedValue(JSON.stringify(mockPaste));
      mockKVClient.set.mockResolvedValue('OK');

      const response = await request(app)
        .get('/api/pastes/test123');

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('content', 'Hello World');
      expect(response.body).toHaveProperty('remaining_views', null);
      expect(response.body).toHaveProperty('expires_at', null);
    });

    it('should return 404 when paste does not exist', async () => {
      mockKVClient.get.mockResolvedValue(null);

      const response = await request(app)
        .get('/api/pastes/nonexistent');

      expect(response.status).toBe(404);
      expect(response.body).toHaveProperty('error', 'Paste not found');
    });

    it('should increment view count when paste is accessed', async () => {
      const mockPaste = {
        id: 'test123',
        content: 'Test',
        created_at: Date.now(),
        expires_at: null,
        max_views: 10,
        current_views: 3
      };

      mockKVClient.get.mockResolvedValue(JSON.stringify(mockPaste));
      mockKVClient.set.mockResolvedValue('OK');

      await request(app).get('/api/pastes/test123');

      expect(mockKVClient.set).toHaveBeenCalled();
      const updatedPaste = JSON.parse(mockKVClient.set.mock.calls[0][1]);
      expect(updatedPaste.current_views).toBe(4);
    });

    it('should return 404 when paste is expired', async () => {
      const mockPaste = {
        id: 'test123',
        content: 'Test',
        created_at: Date.now() - 10000,
        expires_at: Date.now() - 5000,
        max_views: null,
        current_views: 0
      };

      mockKVClient.get.mockResolvedValue(JSON.stringify(mockPaste));

      const response = await request(app)
        .get('/api/pastes/test123');

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Paste not found');
    });

    it('should return 404 when max views exceeded', async () => {
      const mockPaste = {
        id: 'test123',
        content: 'Test',
        created_at: Date.now(),
        expires_at: null,
        max_views: 5,
        current_views: 5
      };

      mockKVClient.get.mockResolvedValue(JSON.stringify(mockPaste));

      const response = await request(app)
        .get('/api/pastes/test123');

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Paste not found');
    });

    it('should calculate remaining views correctly', async () => {
      const mockPaste = {
        id: 'test123',
        content: 'Test',
        created_at: Date.now(),
        expires_at: null,
        max_views: 10,
        current_views: 3
      };

      mockKVClient.get.mockResolvedValue(JSON.stringify(mockPaste));
      mockKVClient.set.mockResolvedValue('OK');

      const response = await request(app)
        .get('/api/pastes/test123');

      expect(response.status).toBe(200);
      expect(response.body.remaining_views).toBe(6);
    });

    it('should return 404 when last view is consumed', async () => {
      const mockPaste = {
        id: 'test123',
        content: 'Test',
        created_at: Date.now(),
        expires_at: null,
        max_views: 5,
        current_views: 4
      };

      mockKVClient.get.mockResolvedValue(JSON.stringify(mockPaste));
      mockKVClient.set.mockResolvedValue('OK');

      const response = await request(app)
        .get('/api/pastes/test123');

      expect(response.status).toBe(404);
    });

    it('should format expires_at as ISO string', async () => {
      const expiryTime = Date.now() + 3600000;
      const mockPaste = {
        id: 'test123',
        content: 'Test',
        created_at: Date.now(),
        expires_at: expiryTime,
        max_views: null,
        current_views: 0
      };

      mockKVClient.get.mockResolvedValue(JSON.stringify(mockPaste));
      mockKVClient.set.mockResolvedValue('OK');

      const response = await request(app)
        .get('/api/pastes/test123');

      expect(response.status).toBe(200);
      expect(response.body.expires_at).toBe(new Date(expiryTime).toISOString());
    });

    it('should handle database errors gracefully', async () => {
      mockKVClient.get.mockRejectedValue(new Error('Database error'));

      const response = await request(app)
        .get('/api/pastes/test123');

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('Internal server error');
    });
  });

  describe('GET /p/:id (HTML view)', () => {
    it('should return HTML page for existing paste', async () => {
      const mockPaste = {
        id: 'test123',
        content: 'Hello World',
        created_at: Date.now(),
        expires_at: null,
        max_views: null,
        current_views: 0
      };

      mockKVClient.get.mockResolvedValue(JSON.stringify(mockPaste));
      mockKVClient.set.mockResolvedValue('OK');

      const response = await request(app)
        .get('/p/test123');

      expect(response.status).toBe(200);
      expect(response.type).toBe('text/html');
      expect(response.text).toContain('Hello World');
      expect(response.text).toContain('Paste Content');
    });

    it('should return 404 HTML page for non-existent paste', async () => {
      mockKVClient.get.mockResolvedValue(null);

      const response = await request(app)
        .get('/p/nonexistent');

      expect(response.status).toBe(404);
      expect(response.type).toBe('text/html');
      expect(response.text).toContain('404 - Paste Not Found');
    });

    it('should escape HTML in paste content', async () => {
      const mockPaste = {
        id: 'test123',
        content: '<script>alert("XSS")</script>',
        created_at: Date.now(),
        expires_at: null,
        max_views: null,
        current_views: 0
      };

      mockKVClient.get.mockResolvedValue(JSON.stringify(mockPaste));
      mockKVClient.set.mockResolvedValue('OK');

      const response = await request(app)
        .get('/p/test123');

      expect(response.status).toBe(200);
      // Check that content is escaped in the display area
      expect(response.text).toContain('&lt;script&gt;alert(&quot;XSS&quot;)&lt;/script&gt;');
      // The content appears twice: once escaped in HTML, once as JS string for clipboard
      // We verify the HTML display section has escaped content by checking it appears within content div
      const contentDivMatch = response.text.match(/<div class="content">(.*?)<\/div>/s);
      expect(contentDivMatch[1]).toContain('&lt;script&gt;');
    });

    it('should display expiry metadata when present', async () => {
      const expiryTime = Date.now() + 3600000;
      const mockPaste = {
        id: 'test123',
        content: 'Test',
        created_at: Date.now(),
        expires_at: expiryTime,
        max_views: null,
        current_views: 0
      };

      mockKVClient.get.mockResolvedValue(JSON.stringify(mockPaste));
      mockKVClient.set.mockResolvedValue('OK');

      const response = await request(app)
        .get('/p/test123');

      expect(response.status).toBe(200);
      expect(response.text).toContain('Expires:');
    });

    it('should display remaining views when max_views is set', async () => {
      const mockPaste = {
        id: 'test123',
        content: 'Test',
        created_at: Date.now(),
        expires_at: null,
        max_views: 10,
        current_views: 3
      };

      mockKVClient.get.mockResolvedValue(JSON.stringify(mockPaste));
      mockKVClient.set.mockResolvedValue('OK');

      const response = await request(app)
        .get('/p/test123');

      expect(response.status).toBe(200);
      expect(response.text).toContain('Remaining views:');
      expect(response.text).toContain('6');
    });

    it('should increment view count for HTML views', async () => {
      const mockPaste = {
        id: 'test123',
        content: 'Test',
        created_at: Date.now(),
        expires_at: null,
        max_views: null,
        current_views: 2
      };

      mockKVClient.get.mockResolvedValue(JSON.stringify(mockPaste));
      mockKVClient.set.mockResolvedValue('OK');

      await request(app).get('/p/test123');

      expect(mockKVClient.set).toHaveBeenCalled();
      const updatedPaste = JSON.parse(mockKVClient.set.mock.calls[0][1]);
      expect(updatedPaste.current_views).toBe(3);
    });
  });
});
