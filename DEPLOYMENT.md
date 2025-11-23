# Deployment Guide

This guide walks you through deploying the Alcovia Intervention Engine to production.

## Prerequisites

- GitHub account (for connecting to deployment platforms)
- Database: Supabase, Neon, or Railway PostgreSQL
- n8n account (cloud or self-hosted)

## Step 1: Database Setup

### Option A: Supabase (Recommended - Free Tier)

1. Go to https://supabase.com and create account
2. Create new project
3. Go to Settings → Database
4. Copy the "Connection string" (URI format)
5. This will be your `DATABASE_URL`

### Option B: Neon (Serverless PostgreSQL)

1. Go to https://neon.tech and create account
2. Create new project
3. Copy connection string
4. Use as `DATABASE_URL`

### Option C: Railway PostgreSQL

1. Railway provides PostgreSQL automatically
2. Connection string will be in Railway dashboard

## Step 2: Backend Deployment

### Option A: Railway (Recommended)

1. **Install Railway CLI**:
   ```bash
   npm i -g @railway/cli
   ```

2. **Login**:
   ```bash
   railway login
   ```

3. **Initialize Project**:
   ```bash
   cd backend
   railway init
   ```

4. **Add PostgreSQL** (if not using external):
   ```bash
   railway add postgresql
   ```

5. **Set Environment Variables**:
   ```bash
   railway variables set DATABASE_URL=$DATABASE_URL
   railway variables set N8N_WEBHOOK_URL=https://your-n8n-instance.com/webhook/intervention
   railway variables set FRONTEND_URL=https://your-frontend.vercel.app
   railway variables set NODE_ENV=production
   ```

6. **Deploy**:
   ```bash
   railway up
   ```

7. **Get Backend URL**:
   - Railway will provide a URL like: `https://your-app.railway.app`
   - Copy this URL

### Option B: Render

1. Go to https://render.com
2. Create new "Web Service"
3. Connect your GitHub repository
4. Set root directory to `backend`
5. Build command: `npm install`
6. Start command: `npm start`
7. Add environment variables in dashboard
8. Deploy

### Option C: Heroku

1. Install Heroku CLI
2. ```bash
   cd backend
   heroku create your-app-name
   heroku addons:create heroku-postgresql:hobby-dev
   heroku config:set N8N_WEBHOOK_URL=https://your-n8n-instance.com/webhook/intervention
   heroku config:set FRONTEND_URL=https://your-frontend.vercel.app
   git push heroku main
   ```

## Step 3: Frontend Deployment

### Option A: Vercel (Recommended)

1. **Install Vercel CLI**:
   ```bash
   npm i -g vercel
   ```

2. **Deploy**:
   ```bash
   cd frontend
   vercel
   ```

3. **Set Environment Variable**:
   - Go to Vercel dashboard → Your project → Settings → Environment Variables
   - Add: `REACT_APP_API_URL` = your backend URL (from Step 2)

4. **Redeploy**:
   ```bash
   vercel --prod
   ```

### Option B: Netlify

1. Go to https://netlify.com
2. Connect GitHub repository
3. Set:
   - Base directory: `frontend`
   - Build command: `npm run build`
   - Publish directory: `frontend/build`
4. Add environment variable: `REACT_APP_API_URL`
5. Deploy

## Step 4: n8n Workflow Setup

1. **Create n8n Account**:
   - Go to https://n8n.io (cloud) or self-host

2. **Create Workflow**:
   - See [n8n-workflow.md](./n8n-workflow.md) for detailed instructions

3. **Get Webhook URL**:
   - Copy the webhook URL from n8n
   - Format: `https://your-instance.n8n.io/webhook/intervention`

4. **Update Backend**:
   - Set `N8N_WEBHOOK_URL` in your backend environment variables
   - Redeploy backend if needed

## Step 5: Update CORS and URLs

1. **Backend CORS**:
   - Update `FRONTEND_URL` in backend to your deployed frontend URL
   - Redeploy backend

2. **Frontend API URL**:
   - Update `REACT_APP_API_URL` in frontend to your deployed backend URL
   - Redeploy frontend

## Step 6: Test Deployment

1. **Health Check**:
   ```bash
   curl https://your-backend.railway.app/health
   ```

2. **Test Frontend**:
   - Open your frontend URL
   - Try submitting a daily check-in with low scores
   - Verify locked state appears

3. **Test n8n**:
   - Check n8n workflow execution
   - Verify email/Slack notification received
   - Test approval flow

## Troubleshooting

### Backend Issues

- **Database Connection**: Verify `DATABASE_URL` is correct
- **CORS Errors**: Check `FRONTEND_URL` matches your frontend domain
- **WebSocket**: Ensure Socket.io is properly configured for production

### Frontend Issues

- **API Calls Failing**: Check `REACT_APP_API_URL` is set correctly
- **WebSocket Not Connecting**: Verify backend URL and CORS settings
- **Build Errors**: Check Node version (should be 16+)

### n8n Issues

- **Webhook Not Receiving**: Verify webhook URL is correct in backend
- **Approval Not Working**: Check n8n workflow execution logs

## Quick Deployment Checklist

- [ ] Database created and connection string obtained
- [ ] Backend deployed and health check passes
- [ ] Frontend deployed and accessible
- [ ] n8n workflow created and webhook URL obtained
- [ ] Environment variables set correctly
- [ ] CORS configured properly
- [ ] Test flow: Submit check-in → Lock → n8n notification → Approve → Unlock

## Environment Variables Summary

### Backend
```
DATABASE_URL=postgresql://...
N8N_WEBHOOK_URL=https://...
FRONTEND_URL=https://...
PORT=3000
NODE_ENV=production
```

### Frontend
```
REACT_APP_API_URL=https://...
```

## Support

If you encounter issues:
1. Check deployment platform logs
2. Verify all environment variables are set
3. Test API endpoints directly with curl/Postman
4. Check browser console for frontend errors
5. Review n8n workflow execution logs

