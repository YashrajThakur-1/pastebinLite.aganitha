const { createClient } = require('@vercel/kv');

// Initialize KV client
let kv;

function getKVClient() {
  if (!kv) {
    // Vercel KV automatically uses environment variables:
    // KV_REST_API_URL and KV_REST_API_TOKEN
    kv = createClient({
      url: process.env.KV_REST_API_URL,
      token: process.env.KV_REST_API_TOKEN,
    });
  }
  return kv;
}

module.exports = { getKVClient };
