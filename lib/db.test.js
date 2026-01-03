import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { promises as fs } from 'fs';
import path from 'path';

// Mock fs promises
const mockFs = {
  access: jest.fn(),
  mkdir: jest.fn(),
  readFile: jest.fn(),
  writeFile: jest.fn(),
  unlink: jest.fn()
};

// Mock the fs module
jest.unstable_mockModule('fs', () => ({
  promises: mockFs
}));

// Import after mocking
const { getKVClient } = await import('./db.js');

describe('KV Client - Database Operations', () => {
  let kvClient;
  const DATA_DIR = path.join(process.cwd(), 'data');

  beforeEach(() => {
    jest.clearAllMocks();
    kvClient = getKVClient();
  });

  describe('get()', () => {
    it('should return parsed JSON data when file exists', async () => {
      const mockData = { id: '123', content: 'test paste' };
      mockFs.access.mockResolvedValue(undefined);
      mockFs.readFile.mockResolvedValue(JSON.stringify(mockData));

      const result = await kvClient.get('paste:123');

      expect(result).toEqual(mockData);
      expect(mockFs.readFile).toHaveBeenCalledWith(
        path.join(DATA_DIR, 'paste_123.json'),
        'utf8'
      );
    });

    it('should return null when file does not exist', async () => {
      mockFs.access.mockResolvedValue(undefined);
      const error = new Error('File not found');
      error.code = 'ENOENT';
      mockFs.readFile.mockRejectedValue(error);

      const result = await kvClient.get('paste:nonexistent');

      expect(result).toBeNull();
    });

    it('should throw error for non-ENOENT errors', async () => {
      mockFs.access.mockResolvedValue(undefined);
      const error = new Error('Permission denied');
      error.code = 'EACCES';
      mockFs.readFile.mockRejectedValue(error);

      await expect(kvClient.get('paste:123')).rejects.toThrow('Permission denied');
    });

    it('should replace colons with underscores in key names', async () => {
      mockFs.access.mockResolvedValue(undefined);
      mockFs.readFile.mockResolvedValue('{"test": "data"}');

      await kvClient.get('paste:user:123');

      expect(mockFs.readFile).toHaveBeenCalledWith(
        path.join(DATA_DIR, 'paste_user_123.json'),
        'utf8'
      );
    });

    it('should create data directory if it does not exist', async () => {
      mockFs.access.mockRejectedValue(new Error('ENOENT'));
      mockFs.mkdir.mockResolvedValue(undefined);
      mockFs.readFile.mockResolvedValue('{"test": "data"}');

      await kvClient.get('paste:123');

      expect(mockFs.mkdir).toHaveBeenCalledWith(DATA_DIR, { recursive: true });
    });
  });

  describe('set()', () => {
    it('should write string value to file', async () => {
      mockFs.access.mockResolvedValue(undefined);
      mockFs.writeFile.mockResolvedValue(undefined);

      const result = await kvClient.set('paste:123', '{"test": "data"}');

      expect(result).toBe('OK');
      expect(mockFs.writeFile).toHaveBeenCalledWith(
        path.join(DATA_DIR, 'paste_123.json'),
        '{"test": "data"}',
        'utf8'
      );
    });

    it('should stringify object value before writing', async () => {
      mockFs.access.mockResolvedValue(undefined);
      mockFs.writeFile.mockResolvedValue(undefined);

      const data = { id: '123', content: 'test' };
      await kvClient.set('paste:123', data);

      expect(mockFs.writeFile).toHaveBeenCalledWith(
        path.join(DATA_DIR, 'paste_123.json'),
        JSON.stringify(data),
        'utf8'
      );
    });

    it('should throw error if write fails', async () => {
      mockFs.access.mockResolvedValue(undefined);
      mockFs.writeFile.mockRejectedValue(new Error('Disk full'));

      await expect(kvClient.set('paste:123', 'data')).rejects.toThrow('Disk full');
    });

    it('should create data directory if it does not exist', async () => {
      mockFs.access.mockRejectedValue(new Error('ENOENT'));
      mockFs.mkdir.mockResolvedValue(undefined);
      mockFs.writeFile.mockResolvedValue(undefined);

      await kvClient.set('paste:123', 'test');

      expect(mockFs.mkdir).toHaveBeenCalledWith(DATA_DIR, { recursive: true });
    });
  });

  describe('expire()', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('should schedule file deletion after specified seconds', async () => {
      mockFs.unlink.mockResolvedValue(undefined);

      const result = await kvClient.expire('paste:123', 10);

      expect(result).toBe(1);

      // Fast-forward time
      jest.advanceTimersByTime(10000);

      await Promise.resolve();

      expect(mockFs.unlink).toHaveBeenCalledWith(
        path.join(DATA_DIR, 'paste_123.json')
      );
    });

    it('should not throw error if file does not exist during expiration', async () => {
      mockFs.unlink.mockRejectedValue(new Error('ENOENT'));

      await kvClient.expire('paste:123', 5);

      jest.advanceTimersByTime(5000);
      await Promise.resolve();

      expect(mockFs.unlink).toHaveBeenCalled();
    });

    it('should handle multiple expirations', async () => {
      mockFs.unlink.mockResolvedValue(undefined);

      await kvClient.expire('paste:1', 5);
      await kvClient.expire('paste:2', 10);

      jest.advanceTimersByTime(5000);
      await Promise.resolve();

      expect(mockFs.unlink).toHaveBeenCalledTimes(1);
      expect(mockFs.unlink).toHaveBeenCalledWith(path.join(DATA_DIR, 'paste_1.json'));

      jest.advanceTimersByTime(5000);
      await Promise.resolve();

      expect(mockFs.unlink).toHaveBeenCalledTimes(2);
      expect(mockFs.unlink).toHaveBeenCalledWith(path.join(DATA_DIR, 'paste_2.json'));
    });
  });
});
