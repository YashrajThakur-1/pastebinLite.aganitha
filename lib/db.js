import { promises as fs } from 'fs';
import path from 'path';

// File-based storage for completely free deployment
const DATA_DIR = path.join(process.cwd(), 'data');

// Ensure data directory exists
const ensureDataDir = async () => {
  try {
    await fs.access(DATA_DIR);
  } catch {
    await fs.mkdir(DATA_DIR, { recursive: true });
  }
};

export const getKVClient = () => ({
  get: async (key) => {
    try {
      await ensureDataDir();
      const filePath = path.join(DATA_DIR, `${key.replace(/:/g, '_')}.json`);
      const data = await fs.readFile(filePath, 'utf8');
      return JSON.parse(data);
    } catch (error) {
      if (error.code === 'ENOENT') {
        return null;
      }
      throw error;
    }
  },

  set: async (key, value) => {
    try {
      await ensureDataDir();
      const filePath = path.join(DATA_DIR, `${key.replace(/:/g, '_')}.json`);
      const data = typeof value === 'string' ? value : JSON.stringify(value);
      await fs.writeFile(filePath, data, 'utf8');
      return 'OK';
    } catch (error) {
      console.error('Error writing file:', error);
      throw error;
    }
  },

  expire: async (key, seconds) => {
    // Schedule deletion after TTL expires
    setTimeout(async () => {
      try {
        const filePath = path.join(DATA_DIR, `${key.replace(/:/g, '_')}.json`);
        await fs.unlink(filePath);
      } catch (error) {
        // Ignore errors if file doesn't exist
      }
    }, seconds * 1000);
    return 1;
  }
});
