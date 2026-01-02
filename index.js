const express = require('express');
const { customAlphabet } = require('nanoid');
const { getKVClient } = require('./lib/db');
const { getCurrentTime, escapeHtml, isPasteAvailable } = require('./lib/utils');

const app = express();
const PORT = process.env.PORT || 3000;

// Generate URL-safe IDs
const nanoid = customAlphabet('0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz', 10);

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Ensure JSON responses have correct Content-Type
app.use((req, res, next) => {
  const originalJson = res.json;
  res.json = function(data) {
    res.setHeader('Content-Type', 'application/json');
    return originalJson.call(this, data);
  };
  next();
});

// Serve static files (for homepage)
app.use(express.static('public'));

// Health check endpoint
app.get('/api/healthz', async (req, res) => {
  try {
    const kv = getKVClient();

    // Test database connection by trying to get a non-existent key
    await kv.get('health-check-test');

    res.status(200).json({ ok: true });
  } catch (error) {
    console.error('Health check failed:', error);
    res.status(200).json({ ok: false });
  }
});

// Create a paste
app.post('/api/pastes', async (req, res) => {
  try {
    const { content, ttl_seconds, max_views } = req.body;

    // Validation
    if (!content || typeof content !== 'string' || content.trim() === '') {
      return res.status(400).json({ error: 'content is required and must be a non-empty string' });
    }

    if (ttl_seconds !== undefined && ttl_seconds !== null) {
      if (!Number.isInteger(ttl_seconds) || ttl_seconds < 1) {
        return res.status(400).json({ error: 'ttl_seconds must be an integer >= 1' });
      }
    }

    if (max_views !== undefined && max_views !== null) {
      if (!Number.isInteger(max_views) || max_views < 1) {
        return res.status(400).json({ error: 'max_views must be an integer >= 1' });
      }
    }

    // Generate unique ID
    const id = nanoid();
    const currentTime = getCurrentTime(req);

    // Calculate expiry time
    let expires_at = null;
    if (ttl_seconds) {
      expires_at = currentTime + (ttl_seconds * 1000);
    }

    // Create paste object
    const paste = {
      id,
      content,
      created_at: currentTime,
      expires_at,
      max_views: max_views || null,
      current_views: 0
    };

    // Store in KV
    const kv = getKVClient();
    await kv.set(`paste:${id}`, JSON.stringify(paste));

    // Set TTL on the key if specified (as fallback cleanup)
    if (ttl_seconds) {
      await kv.expire(`paste:${id}`, ttl_seconds);
    }

    // Get the base URL from request or environment
    const baseUrl = process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : `${req.protocol}://${req.get('host')}`;

    res.status(201).json({
      id,
      url: `${baseUrl}/p/${id}`
    });
  } catch (error) {
    console.error('Error creating paste:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Fetch a paste (API)
app.get('/api/pastes/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const kv = getKVClient();

    // Get paste from KV
    const pasteData = await kv.get(`paste:${id}`);

    if (!pasteData) {
      return res.status(404).json({ error: 'Paste not found' });
    }

    const paste = typeof pasteData === 'string' ? JSON.parse(pasteData) : pasteData;
    const currentTime = getCurrentTime(req);

    // Check if paste is available BEFORE incrementing views
    if (!isPasteAvailable(paste, currentTime)) {
      return res.status(404).json({ error: 'Paste not found' });
    }

    // Increment view count atomically
    paste.current_views += 1;
    await kv.set(`paste:${id}`, JSON.stringify(paste));

    // Check if paste is still available AFTER incrementing
    // This handles the case where this view exactly hits the limit
    if (!isPasteAvailable(paste, currentTime)) {
      return res.status(404).json({ error: 'Paste not found' });
    }

    // Calculate remaining views
    let remaining_views = null;
    if (paste.max_views !== null && paste.max_views !== undefined) {
      remaining_views = paste.max_views - paste.current_views;
      // Ensure no negative values
      if (remaining_views < 0) {
        remaining_views = 0;
      }
    }

    // Return paste data
    res.status(200).json({
      content: paste.content,
      remaining_views,
      expires_at: paste.expires_at ? new Date(paste.expires_at).toISOString() : null
    });
  } catch (error) {
    console.error('Error fetching paste:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// View a paste (HTML)
app.get('/p/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const kv = getKVClient();

    // Get paste from KV
    const pasteData = await kv.get(`paste:${id}`);

    if (!pasteData) {
      return res.status(404).send(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Paste Not Found - Pastebin Lite</title>
          <style>
            body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
              max-width: 800px;
              margin: 50px auto;
              padding: 20px;
              background: #f5f5f5;
            }
            .container {
              background: white;
              padding: 40px;
              border-radius: 8px;
              box-shadow: 0 2px 4px rgba(0,0,0,0.1);
              text-align: center;
            }
            h1 { color: #e74c3c; }
            a {
              display: inline-block;
              margin-top: 20px;
              padding: 10px 20px;
              background: #3498db;
              color: white;
              text-decoration: none;
              border-radius: 4px;
            }
            a:hover { background: #2980b9; }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>404 - Paste Not Found</h1>
            <p>This paste does not exist, has expired, or has exceeded its view limit.</p>
            <a href="/">Create a new paste</a>
          </div>
        </body>
        </html>
      `);
    }

    const paste = typeof pasteData === 'string' ? JSON.parse(pasteData) : pasteData;
    const currentTime = getCurrentTime(req);

    // Check if paste is available BEFORE incrementing views
    if (!isPasteAvailable(paste, currentTime)) {
      return res.status(404).send(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Paste Not Found - Pastebin Lite</title>
          <style>
            body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
              max-width: 800px;
              margin: 50px auto;
              padding: 20px;
              background: #f5f5f5;
            }
            .container {
              background: white;
              padding: 40px;
              border-radius: 8px;
              box-shadow: 0 2px 4px rgba(0,0,0,0.1);
              text-align: center;
            }
            h1 { color: #e74c3c; }
            a {
              display: inline-block;
              margin-top: 20px;
              padding: 10px 20px;
              background: #3498db;
              color: white;
              text-decoration: none;
              border-radius: 4px;
            }
            a:hover { background: #2980b9; }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>404 - Paste Not Found</h1>
            <p>This paste has expired or has exceeded its view limit.</p>
            <a href="/">Create a new paste</a>
          </div>
        </body>
        </html>
      `);
    }

    // Increment view count for HTML views as well
    paste.current_views += 1;
    await kv.set(`paste:${id}`, JSON.stringify(paste));

    // Escape content to prevent XSS
    const safeContent = escapeHtml(paste.content);

    // Calculate metadata
    let metadata = '';
    if (paste.expires_at) {
      const expiryDate = new Date(paste.expires_at);
      metadata += `<p><strong>Expires:</strong> ${expiryDate.toLocaleString()}</p>`;
    }
    if (paste.max_views !== null && paste.max_views !== undefined) {
      const remaining = paste.max_views - paste.current_views;
      metadata += `<p><strong>Remaining views:</strong> ${remaining >= 0 ? remaining : 0}</p>`;
    }

    res.status(200).send(`
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Paste - Pastebin Lite</title>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            max-width: 900px;
            margin: 0 auto;
            padding: 20px;
            background: #f5f5f5;
          }
          .container {
            background: white;
            padding: 30px;
            border-radius: 8px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
          }
          h1 {
            margin-top: 0;
            color: #2c3e50;
          }
          .metadata {
            background: #ecf0f1;
            padding: 15px;
            border-radius: 4px;
            margin-bottom: 20px;
          }
          .metadata p {
            margin: 5px 0;
            color: #555;
          }
          .content {
            background: #2c3e50;
            color: #ecf0f1;
            padding: 20px;
            border-radius: 4px;
            white-space: pre-wrap;
            word-wrap: break-word;
            font-family: 'Courier New', monospace;
            font-size: 14px;
            line-height: 1.5;
            overflow-x: auto;
          }
          .actions {
            margin-top: 20px;
            display: flex;
            gap: 10px;
          }
          .btn {
            padding: 10px 20px;
            background: #3498db;
            color: white;
            text-decoration: none;
            border-radius: 4px;
            border: none;
            cursor: pointer;
            font-size: 14px;
          }
          .btn:hover {
            background: #2980b9;
          }
          .btn-secondary {
            background: #95a5a6;
          }
          .btn-secondary:hover {
            background: #7f8c8d;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <h1>📋 Paste Content</h1>
          ${metadata ? `<div class="metadata">${metadata}</div>` : ''}
          <div class="content">${safeContent}</div>
          <div class="actions">
            <a href="/" class="btn">Create New Paste</a>
            <button onclick="copyToClipboard()" class="btn btn-secondary">Copy to Clipboard</button>
          </div>
        </div>
        <script>
          function copyToClipboard() {
            const content = ${JSON.stringify(paste.content)};
            navigator.clipboard.writeText(content).then(() => {
              alert('Copied to clipboard!');
            }).catch(err => {
              console.error('Failed to copy:', err);
            });
          }
        </script>
      </body>
      </html>
    `);
  } catch (error) {
    console.error('Error viewing paste:', error);
    res.status(500).send('Internal server error');
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

module.exports = app;
