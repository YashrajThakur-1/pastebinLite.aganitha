# Quick Start Guide

Get your Pastebin Lite application running in minutes!

## 🚀 Super Quick Start (Local Testing)

### Option 1: With Vercel KV (Recommended for Production)

1. **Install Dependencies**

   ```bash
   cd "I:\Sopa Event\Sopa - Old Backend Code"
   npm install
   ```

2. **Set Up Vercel KV**

   ```bash
   # Install Vercel CLI
   npm install -g vercel

   # Login to Vercel
   vercel login

   # Create KV store
   vercel kv create
   ```

   Save the `KV_REST_API_URL` and `KV_REST_API_TOKEN` values!

3. **Create .env File**

   ```bash
   # Copy example
   cp .env.example .env

   # Edit .env and add your KV credentials
   ```

   Your `.env` should look like:

   ```env
   KV_REST_API_URL=https://YOUR_KV_URL.kv.vercel-storage.com
   KV_REST_API_TOKEN=YOUR_TOKEN_HERE
   TEST_MODE=0
   PORT=3000
   ```

4. **Start Server**

   ```bash
   npm start
   ```

5. **Test**
   Open browser: http://localhost:3000

---

### Option 2: Quick Test Without Database (Development Only)

For quick local testing without setting up KV, you can create a mock version:

1. **Create a Mock DB** (lib/db-mock.js):

   ```javascript
   // Temporary in-memory storage for local testing
   const store = new Map();

   function getKVClient() {
     return {
       get: async (key) => {
         const data = store.get(key);
         return data ? JSON.parse(data) : null;
       },
       set: async (key, value) => {
         store.set(key, value);
       },
       expire: async (key, seconds) => {
         // Mock implementation - won't actually expire
         setTimeout(() => store.delete(key), seconds * 1000);
       },
     };
   }

   module.exports = { getKVClient };
   ```

2. **Update index.js** to use mock DB:

   ```javascript
   // Change line 3 from:
   const { getKVClient } = require("./lib/db");
   // To:
   const { getKVClient } = require("./lib/db-mock");
   ```

3. **Start Server**
   ```bash
   npm start
   ```

**⚠️ Warning**: This is ONLY for local testing! Mock DB won't persist data across server restarts and won't work on Vercel.

---

## 🧪 Quick Test Commands

Once server is running, test in another terminal:

### 1. Health Check

```bash
curl http://localhost:3000/api/healthz
```

### 2. Create a Paste

```bash
curl -X POST http://localhost:3000/api/pastes \
  -H "Content-Type: application/json" \
  -d '{"content":"Hello, World!"}'
```

### 3. Fetch Paste (replace {id} with actual ID)

```bash
curl http://localhost:3000/api/pastes/{id}
```

### 4. View in Browser

Open: `http://localhost:3000/p/{id}`

---

## 🌐 Deploy to Vercel (Production)

### One-Command Deploy

```bash
# Login
vercel login

# Deploy
vercel --prod
```

Vercel will:

1. Deploy your application
2. Provide a URL
3. Automatically connect KV if already created

### Set Environment Variables

```bash
vercel env add KV_REST_API_URL
vercel env add KV_REST_API_TOKEN
```

Choose "all environments" when prompted.

---

## 📋 Common Issues & Solutions

### Issue: "Cannot find module '@vercel/kv'"

**Solution**: Run `npm install`

### Issue: "Health check returns {ok: false}"

**Solution**:

- Check KV credentials in `.env`
- Verify KV store exists in Vercel dashboard
- Ensure environment variables are correct

### Issue: "Port 3000 already in use"

**Solution**: Change port in `.env` or kill existing process:

```bash
# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# Linux/Mac
lsof -ti:3000 | xargs kill
```

### Issue: "Cannot connect to KV"

**Solution**:

1. Go to https://vercel.com/dashboard/stores
2. Verify KV store exists
3. Click on store → Copy credentials
4. Update `.env` file

---

## 🎯 Production Deployment Checklist

Before deploying to production:

- [ ] KV store created on Vercel
- [ ] Environment variables set
- [ ] `.env` file NOT committed (check `.gitignore`)
- [ ] Code pushed to GitHub
- [ ] All tests pass locally
- [ ] Health check returns `{ok: true}`

---

## 📱 Testing Workflow

1. **Start Server**: `npm start`
2. **Open Browser**: http://localhost:3000
3. **Create Paste**: Fill form and submit
4. **Copy URL**: Click "Copy" button
5. **View Paste**: Visit the URL
6. **Test Constraints**: Try different TTL and max_views values

---

## 🔧 Development Commands

```bash
# Install dependencies
npm install

# Start server
npm start

# Start with environment variables
TEST_MODE=1 npm start

# Check package vulnerabilities
npm audit

# Update dependencies
npm update
```

---

## 📚 Further Reading

- [README.md](README.md) - Complete documentation
- [TESTING.md](TESTING.md) - Comprehensive test guide
- [DEPLOYMENT.md](DEPLOYMENT.md) - Detailed deployment instructions
- [ASSIGNMENT-CHECKLIST.md](ASSIGNMENT-CHECKLIST.md) - Requirements verification

---

## 🆘 Getting Help

### Check Logs

Server logs will show:

- API requests
- Database connections
- Errors

### Debug Mode

Add console.log statements in `index.js`:

```javascript
console.log("Paste created:", paste);
console.log("Current time:", currentTime);
```

### Vercel Logs

```bash
vercel logs
```

Or visit: https://vercel.com/dashboard → Your Project → Logs

---

## ✅ Success Indicators

You'll know everything is working when:

1. ✅ `npm start` runs without errors
2. ✅ Health check returns `{ok: true}`
3. ✅ Can create pastes via UI
4. ✅ Can view pastes via URL
5. ✅ TTL expiry works
6. ✅ View limits work

---

## 🎉 You're Ready!

Your Pastebin Lite application is now ready for:

- Local development
- Testing
- Deployment to Vercel
- Submission for your assignment

**Good luck with your career opportunity!** 🚀

---

## ⏱️ Time Estimate

- Local Setup: 5-10 minutes
- Vercel Deployment: 5-10 minutes
- Testing: 10-15 minutes
- **Total**: ~20-35 minutes

---

## 📞 Support

If you encounter issues:

1. Check this guide
2. Read [DEPLOYMENT.md](DEPLOYMENT.md)
3. Check Vercel documentation
4. Review server logs
