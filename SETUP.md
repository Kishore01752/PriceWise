# Quick Setup Guide

## The "Failed to fetch" Error

This error occurs when the **backend server is not running**. The frontend needs the backend API to scrape product prices.

## Solution: Start the Backend Server

### Step 1: Install Backend Dependencies

Open a terminal in the project root and run:

```bash
cd server
npm install
cd ..
```

This will install:
- Express.js
- Puppeteer
- CORS

### Step 2: Start the Backend Server

**Option A: Run backend separately (Recommended for debugging)**

Open a terminal and run:
```bash
cd server
npm start
```

You should see: `🚀 Server running on http://localhost:5000`

**Option B: Run both frontend and backend together**

From the project root:
```bash
npm run dev:all
```

### Step 3: Start the Frontend (if not already running)

In a separate terminal:
```bash
npm run dev
```

The frontend will be available at: http://localhost:3000

## Verify Backend is Running

1. Open your browser and go to: http://localhost:5000/api/health
2. You should see: `{"status":"ok","message":"PriceWise API is running"}`

If you see this, the backend is working correctly!

## Troubleshooting

### Port 5000 already in use?
Change the port in `server/index.js`:
```javascript
const PORT = process.env.PORT || 5001; // Change to 5001 or any available port
```

Then update `vite.config.ts`:
```javascript
proxy: {
  '/api': {
    target: 'http://localhost:5001', // Match the new port
    changeOrigin: true,
  }
}
```

### Puppeteer installation issues?
Puppeteer downloads Chromium automatically. If it fails:
- Make sure you have internet connection
- Try: `cd server && npm install puppeteer --force`

### Still getting "Failed to fetch"?
1. Check browser console (F12) for detailed error
2. Verify backend is running on port 5000
3. Check that no firewall is blocking the connection
4. Make sure both frontend (port 3000) and backend (port 5000) are running

## Sign Up & Price History (Optional)

To use **Login/Signup** and **Price History** features:

1. Install and start **MongoDB** (https://www.mongodb.com/try/download/community)
2. Create `server/.env` (copy from `server/.env.example`) and set `MONGODB_URI` if needed
3. Restart the backend

Without MongoDB, the app works normally but signup/login and price history are disabled.
