# Deployment Guide

This guide provides step-by-step instructions for deploying the Pastebin Lite application to Vercel.

## Quick Deployment to Vercel

### Option 1: Using Vercel CLI (Recommended)

#### Step 1: Install Vercel CLI

```bash
npm install -g vercel
```

#### Step 2: Login to Vercel

```bash
vercel login
```

Follow the prompts to authenticate.

#### Step 3: Create Vercel KV Store

```bash
vercel kv create
```

Choose a name for your KV store (e.g., `pastebin-lite-kv`).

This will output:
- `KV_REST_API_URL`
- `KV_REST_API_TOKEN`

**Save these values!**

#### Step 4: Link Your Project

```bash
cd "I:\Sopa Event\Sopa - Old Backend Code"
vercel link
```

Choose or create a new project.

#### Step 5: Add Environment Variables

```bash
vercel env add KV_REST_API_URL
# Paste the KV_REST_API_URL value when prompted

vercel env add KV_REST_API_TOKEN
# Paste the KV_REST_API_TOKEN value when prompted
```

Add for all environments (production, preview, development).

Optionally, add TEST_MODE for testing:

```bash
vercel env add TEST_MODE
# Enter: 1
```

#### Step 6: Deploy to Production

```bash
vercel --prod
```

Your app will be deployed! You'll receive a URL like:
`https://your-project-name.vercel.app`

---

### Option 2: Using Vercel Dashboard (Web UI)

#### Step 1: Push to GitHub

1. Initialize git repository:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: Pastebin Lite implementation"
   ```

2. Create a repository on GitHub

3. Push your code:
   ```bash
   git remote add origin https://github.com/yourusername/pastebin-lite.git
   git branch -M main
   git push -u origin main
   ```

#### Step 2: Import Project to Vercel

1. Go to [vercel.com/dashboard](https://vercel.com/dashboard)
2. Click "Add New..." → "Project"
3. Import your GitHub repository
4. Configure project:
   - **Framework Preset**: Other
   - **Build Command**: `npm install` (or leave empty)
   - **Output Directory**: Leave empty
   - **Install Command**: `npm install`

#### Step 3: Create KV Store

1. Go to [vercel.com/dashboard/stores](https://vercel.com/dashboard/stores)
2. Click "Create Database"
3. Choose "KV"
4. Name it (e.g., `pastebin-lite-kv`)
5. Select your region
6. Click "Create"

#### Step 4: Connect KV to Project

1. In your KV store dashboard, click "Connect to Project"
2. Select your Pastebin Lite project
3. Environment variables will be automatically added

#### Step 5: Deploy

1. Go back to your project dashboard
2. Click "Deploy"
3. Wait for deployment to complete

Your app is now live! 🎉

---

## Verifying Deployment

### 1. Test Health Check

```bash
curl https://your-app.vercel.app/api/healthz
```

Should return: `{"ok":true}`

### 2. Create a Test Paste

```bash
curl -X POST https://your-app.vercel.app/api/pastes \
  -H "Content-Type: application/json" \
  -d '{"content":"Hello from Vercel!"}'
```

Should return an ID and URL.

### 3. View the Paste

Visit the returned URL in your browser.

---

## Environment Variables Reference

| Variable | Required | Description |
|----------|----------|-------------|
| `KV_REST_API_URL` | Yes | Vercel KV REST API URL |
| `KV_REST_API_TOKEN` | Yes | Vercel KV authentication token |
| `TEST_MODE` | No | Set to `1` to enable deterministic testing |
| `PORT` | No | Port number (auto-configured on Vercel) |

---

## Troubleshooting

### Issue: 500 Error on Deployment

**Cause**: Missing environment variables

**Solution**:
1. Check that `KV_REST_API_URL` and `KV_REST_API_TOKEN` are set
2. Verify KV store is created and connected
3. Redeploy the project

### Issue: Health Check Returns `{"ok":false}`

**Cause**: Cannot connect to KV store

**Solution**:
1. Verify KV store exists
2. Check environment variables are correct
3. Ensure KV store is in the same region as your deployment

### Issue: Pastes Not Persisting

**Cause**: Using in-memory storage instead of KV

**Solution**:
1. Confirm KV environment variables are set
2. Check Vercel logs for connection errors
3. Restart deployment

---

## Post-Deployment Checklist

- [ ] Health check returns `{"ok":true}`
- [ ] Can create pastes via UI
- [ ] Can create pastes via API
- [ ] Can view pastes in browser
- [ ] Can fetch pastes via API
- [ ] TTL expiry works correctly
- [ ] View limits work correctly
- [ ] XSS protection prevents script execution
- [ ] 404 errors return proper JSON responses
- [ ] All API responses have `Content-Type: application/json`

---

## Updating Your Deployment

### Via CLI

```bash
# Make your changes
git add .
git commit -m "Update: description of changes"

# Deploy
vercel --prod
```

### Via GitHub

Simply push to your `main` branch:

```bash
git push origin main
```

Vercel will automatically redeploy.

---

## Monitoring

### View Logs

```bash
vercel logs
```

Or visit your project dashboard on Vercel to view logs in the web UI.

### Check KV Usage

Go to [vercel.com/dashboard/stores](https://vercel.com/dashboard/stores) and click on your KV store to see:
- Total keys
- Storage usage
- Request count

---

## Cost Considerations

### Vercel Free Tier Includes:
- 100 GB-hours of function execution
- 100 GB bandwidth
- Unlimited deployments

### Vercel KV Free Tier Includes:
- 256 MB storage
- 10,000 commands per day
- 100 MB bandwidth per day

For this assignment, the free tier should be more than sufficient.

---

## Need Help?

- [Vercel Documentation](https://vercel.com/docs)
- [Vercel KV Documentation](https://vercel.com/docs/storage/vercel-kv)
- [Vercel Support](https://vercel.com/support)

---

## Final Submission Checklist

Before submitting your assignment, ensure you have:

- [ ] Deployed URL (e.g., `https://your-app.vercel.app`)
- [ ] Public GitHub repository URL
- [ ] README.md with:
  - [ ] Project description
  - [ ] Local setup instructions
  - [ ] Persistence layer explanation
  - [ ] Design decisions
- [ ] No hardcoded localhost URLs in code
- [ ] No secrets committed to repository
- [ ] `.gitignore` includes `.env`
- [ ] All automated tests pass

Good luck with your submission! 🚀
